'use client';

import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { IconButton } from '@/components/ui/button';
import { addMonths, currentMonthKey, monthLong, monthRange, monthShort } from '@/lib/dates';
import { formatBRL } from '@/lib/money';

const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const formatCompact = (cents: number) => compact.format(cents / 100);

const VISIBLE_BEFORE = 4;
const VISIBLE_AFTER = 1;
const VIEW_WIDTH = 600;
const VIEW_HEIGHT = 100;

interface Point {
  x: number;
  y: number;
}

function smoothPath(points: Point[]): string {
  if (points.length < 2) return '';
  const tension = 0.5;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension * 2;
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension * 2;
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension * 2;
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension * 2;
    path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

export const stripRange = (month: string) => ({
  from: addMonths(month, -VISIBLE_BEFORE),
  to: addMonths(month, VISIBLE_AFTER),
});

export function MonthStrip({
  month,
  onSelect,
  valueOf,
  subtitle,
}: {
  month: string;
  onSelect: (month: string) => void;
  valueOf: (monthKey: string) => number;
  subtitle: string;
}) {
  const { from, to } = stripRange(month);
  const current = currentMonthKey();
  const months = useMemo(() => monthRange(from, to), [from, to]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      if (event.key === 'ArrowLeft') onSelect(addMonths(month, -1));
      if (event.key === 'ArrowRight') onSelect(addMonths(month, 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [month, onSelect]);

  const values = months.map((key) => valueOf(key));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const columnWidth = VIEW_WIDTH / months.length;

  const points: Point[] = values.map((value, index) => ({
    x: columnWidth * (index + 0.5),
    y: max === min ? 64 : 72 - ((value - min) / (max - min)) * 17,
  }));
  const extended = points.length
    ? [{ x: 0, y: points[0].y }, ...points, { x: VIEW_WIDTH, y: points[points.length - 1].y }]
    : [];

  return (
    <GlassCard className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconButton
            aria-label="Mês anterior"
            onClick={() => onSelect(addMonths(month, -1))}
            className="border border-white/10"
          >
            <ChevronLeft size={16} />
          </IconButton>
          <div>
            <p className="text-xl font-semibold text-white">{monthLong(month)}</p>
            <p className="text-sm text-gray-400">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {month !== current && (
            <button
              onClick={() => onSelect(current)}
              className="h-8 rounded-lg border border-accent/40 bg-accent/15 px-3 text-sm font-medium text-blue-200 transition hover:bg-accent/25"
            >
              Ir para o mês atual
            </button>
          )}
          <IconButton
            aria-label="Próximo mês"
            onClick={() => onSelect(addMonths(month, 1))}
            className="border border-white/10"
          >
            <ChevronRight size={16} />
          </IconButton>
        </div>
      </div>

      <div className="relative rounded-lg bg-black/20 p-2 sm:p-3">
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-2 inset-y-2 z-10 h-[calc(100%-1rem)] w-[calc(100%-1rem)] sm:inset-x-3 sm:inset-y-3 sm:h-[calc(100%-1.5rem)] sm:w-[calc(100%-1.5rem)]"
        >
          <path
            d={smoothPath(extended)}
            fill="none"
            stroke="#3B82F6"
            strokeWidth={2.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div
          className="relative grid gap-1 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
        >
          {months.map((key, index) => {
            const selected = key === month;
            const future = key > current;
            return (
              <button
                key={key}
                onClick={() => onSelect(key)}
                aria-pressed={selected}
                className={clsx(
                  'flex h-40 flex-col items-center justify-between rounded-md border px-0 py-3 transition sm:px-2',
                  selected && 'border-accent bg-accent/15',
                  !selected &&
                    !future &&
                    key !== current &&
                    'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]',
                  !selected && key === current && 'border-accent/50 bg-white/[0.06] hover:bg-white/[0.1]',
                  !selected &&
                    future &&
                    'border-dashed border-white/15 bg-transparent opacity-70 hover:opacity-100',
                )}
              >
                <span className="flex flex-col items-center gap-2">
                  <span className={clsx('text-base font-semibold', 'text-white')}>{monthShort(key)}</span>
                  {key === current && (
                    <span className="rounded bg-blue-600 px-1 py-1 text-[0.625rem] font-semibold uppercase text-white sm:px-2 sm:text-[0.7rem]">
                      Atual
                    </span>
                  )}
                </span>
                <span className="whitespace-nowrap text-xs font-semibold text-white sm:hidden">
                  {formatCompact(values[index])}
                </span>
                <span className="hidden whitespace-nowrap text-sm font-semibold text-white sm:block lg:text-base">
                  {formatBRL(values[index])}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pointer-events-none absolute inset-x-2 inset-y-2 z-20 sm:inset-x-3 sm:inset-y-3">
          {points.map((point, index) => (
            <span
              key={months[index]}
              className={clsx(
                'absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-[#0A0C12]',
                months[index] === month ? 'h-4 w-4 border-accent' : 'h-3 w-3 border-accent',
              )}
              style={{ left: `${(point.x / VIEW_WIDTH) * 100}%`, top: `${point.y}%` }}
            />
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
