'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDateBR, formatDayMonth } from '@/lib/dates';
import { formatBRL, formatBRLRounded } from '@/lib/money';
import type { ReserveMovementDTO } from '@/types/finance';

const COLORS = { DEPOSIT: '#199E70', WITHDRAW: '#E66767' };
const NAMES = { DEPOSIT: 'Entrou', WITHDRAW: 'Saiu' };
const BAR_SPACE = 104;

const signed = (cents: number) => `${cents < 0 ? '−' : '+'} ${formatBRL(Math.abs(cents))}`;

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ReserveMovementDTO }[];
}) {
  const movement = payload?.[0]?.payload;
  if (!active || !movement) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#141824]/95 px-3 py-2 text-xs shadow-glass">
      <p className="mb-1 font-semibold text-gray-100">{formatDateBR(movement.date)}</p>
      <p className="flex items-center gap-2 text-gray-300">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[movement.kind] }} />
        {NAMES[movement.kind]}{' '}
        <span className="font-medium text-white">{formatBRL(movement.amountCents)}</span>
      </p>
    </div>
  );
}

export function MovementChart({ movements }: { movements: ReserveMovementDTO[] }) {
  const rows = [...movements].reverse().map((movement) => ({
    ...movement,
    value: movement.kind === 'DEPOSIT' ? movement.amountCents : -movement.amountCents,
  }));
  const total = (kind: ReserveMovementDTO['kind']) =>
    movements.reduce((sum, movement) => sum + (movement.kind === kind ? movement.amountCents : 0), 0);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-4 text-xs text-gray-400">
        {(['DEPOSIT', 'WITHDRAW'] as const).map((kind) => (
          <span key={kind} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[kind] }} />
            {NAMES[kind]} <span className="font-semibold text-gray-100">{formatBRL(total(kind))}</span>
          </span>
        ))}
      </div>
      <div className="overflow-x-auto">
        <div className="h-64" style={{ minWidth: rows.length * BAR_SPACE }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="id"
                tick={{ fill: '#6B7280', fontSize: 13 }}
                axisLine={false}
                tickLine={false}
                interval={0}
                tickFormatter={(id: string) => formatDayMonth(rows.find((row) => row.id === id)?.date ?? '')}
              />
              <YAxis
                tick={{ fill: '#6B7280', fontSize: 13 }}
                axisLine={false}
                tickLine={false}
                width={84}
                padding={{ bottom: 20 }}
                tickFormatter={(value: number) => formatBRLRounded(value)}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
              <ReferenceLine y={0} stroke="rgba(255,255,255,0.25)" />
              <Bar dataKey="value" maxBarSize={32} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                {rows.map((row) => (
                  <Cell key={row.id} fill={COLORS[row.kind]} />
                ))}
                <LabelList
                  dataKey="value"
                  content={({ x, y, width, height, value }) => {
                    const cents = Number(value);
                    const top = Math.min(Number(y), Number(y) + Number(height));
                    const bottom = Math.max(Number(y), Number(y) + Number(height));
                    return (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={cents < 0 ? bottom + 15 : top - 7}
                        textAnchor="middle"
                        fill="#D1D5DB"
                        fontSize={12}
                      >
                        {signed(cents)}
                      </text>
                    );
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
