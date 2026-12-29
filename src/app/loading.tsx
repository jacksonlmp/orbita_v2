import { GlassCard } from '@/components/ui/glass-card';

export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Carregando">
      <div className="h-10 w-56 rounded-lg bg-white/5" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <GlassCard key={index} className="h-28" />
        ))}
      </div>
      <GlassCard className="h-80" />
    </div>
  );
}
