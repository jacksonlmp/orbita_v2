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
      <div className="shrink-0 text-gray-400">{icon}</div>
      <div className="min-w-0">
        <p className="text-sm text-gray-400">{label}</p>
        <p className="truncate text-xl font-semibold text-white">{value}</p>
        {hint && <p className="text-xs text-gray-400">{hint}</p>}
      </div>
    </GlassCard>
  );
}
