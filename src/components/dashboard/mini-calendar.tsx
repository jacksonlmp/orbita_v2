import clsx from 'clsx';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { daysInMonth, monthLong, parseMonthKey, todayISO } from '@/lib/dates';
import type { EntryDTO } from '@/types/finance';

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export function MiniCalendar({ month, entries }: { month: string; entries: EntryDTO[] | undefined }) {
  const { year, month: monthNumber } = parseMonthKey(month);
  const offset = (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;
  const total = daysInMonth(month);
  const today = todayISO();

  const dueDays = new Map<number, 'pending' | 'paid'>();
  for (const entry of entries ?? []) {
    const day = Number(entry.dueDate.slice(8, 10));
    if (entry.type !== 'EXPENSE') continue;
    if (!entry.paid) dueDays.set(day, 'pending');
    else if (!dueDays.has(day)) dueDays.set(day, 'paid');
  }

  const cells: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: total }, (_, index) => index + 1),
  ];

  return (
    <GlassCard className="p-5">
      <CardHeader
        title="Calendário"
        subtitle={monthLong(month)}
        action={
          <Link href="/financeiro" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className="pb-1 text-gray-500">
            {weekday}
          </span>
        ))}
        {cells.map((day, index) => {
          if (day === null) return <span key={`empty-${index}`} />;
          const iso = `${month}-${String(day).padStart(2, '0')}`;
          const status = dueDays.get(day);
          return (
            <span key={day} className="flex flex-col items-center gap-0.5 py-0.5">
              <span
                className={clsx(
                  'flex h-8 w-8 items-center justify-center rounded-full text-sm',
                  iso === today ? 'bg-accent font-semibold text-white shadow-glow' : 'text-gray-300',
                )}
              >
                {day}
              </span>
              <span
                className={clsx(
                  'h-1 w-1 rounded-full',
                  status === 'pending' && 'bg-warn',
                  status === 'paid' && 'bg-ok',
                  !status && 'bg-transparent',
                )}
              />
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-warn" /> Pendente
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ok" /> Pago
        </span>
      </div>
    </GlassCard>
  );
}
