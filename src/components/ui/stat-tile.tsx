import type { ReactNode } from 'react';
import { GlassCard } from '@/components/ui/glass-card';

export function StatTile({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <GlassCard className="flex items-center gap-4 p-4">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/5 text-accent">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-400">{label}</p>
        <p className="truncate text-xl font-bold text-white">{value}</p>
        {hint && <p className="text-xs text-gray-500">{hint}</p>}
      </div>
    </GlassCard>
  );
}
