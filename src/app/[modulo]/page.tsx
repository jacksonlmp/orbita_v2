import { Hammer } from 'lucide-react';
import { notFound } from 'next/navigation';
import { GlassCard } from '@/components/ui/glass-card';
import { ModuleIcon } from '@/components/ui/module-icon';
import { findModuleByHref } from '@/modules/registry';

export default async function ModulePlaceholder({ params }: { params: Promise<{ modulo: string }> }) {
  const { modulo } = await params;
  const definition = findModuleByHref(modulo);
  if (!definition) notFound();

  return (
    <GlassCard className="flex min-h-[420px] flex-col items-center justify-center gap-4 p-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 text-accent">
        <ModuleIcon name={definition.icon} size={28} />
      </div>
      <div>
        <h1 className="text-xl font-semibold text-white">{definition.name}</h1>
        <p className="mt-1 max-w-sm text-sm text-gray-400">{definition.description}</p>
      </div>
      <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-300">
        <Hammer size={14} /> Este módulo ainda está em construção
      </div>
    </GlassCard>
  );
}
