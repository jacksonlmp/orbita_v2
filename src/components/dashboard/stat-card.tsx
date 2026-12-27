import clsx from 'clsx';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { GlassCard } from '@/components/ui/glass-card';

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map(
    (value, index) => `${(index / (values.length - 1)) * 100},${88 - ((value - min) / range) * 76}`,
  );
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="hidden h-12 w-24 shrink-0 overflow-visible 2xl:block"
    >
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  icon,
  tint,
  trend,
  trendLabel,
  series,
  color = '#60A5FA',
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tint: string;
  trend?: number | null;
  trendLabel?: string;
  series?: number[];
  color?: string;
}) {
  return (
    <GlassCard className="flex items-center gap-4 p-4">
      <div className={clsx('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', tint)}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-gray-200">{label}</p>
        <p className="mt-1 truncate text-xl font-bold tracking-tight text-white">{value}</p>
        {trendLabel && (
          <p
            className={clsx(
              'mt-1 flex items-center gap-1 text-xs',
              trend === undefined || trend === null
                ? 'text-gray-500'
                : trend >= 0
                  ? 'text-green-400'
                  : 'text-red-400',
            )}
          >
            {trend !== undefined &&
              trend !== null &&
              (trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />)}
            {trendLabel}
          </p>
        )}
      </div>
      {series && <Sparkline values={series} color={color} />}
    </GlassCard>
  );
}
