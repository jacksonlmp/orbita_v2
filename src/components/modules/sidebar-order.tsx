'use client';

import clsx from 'clsx';
import { ArrowDown, ArrowUp, GripVertical, LayoutDashboard } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { ModuleIcon } from '@/components/ui/module-icon';
import { mergeOrder } from '@/domain/modules/order';
import { moveInList } from '@/domain/projects/ordering';
import { useModuleOrderMutation } from '@/hooks/finance';
import type { ModuleDTO } from '@/types/finance';

const row = 'flex items-center gap-3 rounded-lg border p-3';

export function SidebarOrder({ modules }: { modules: ModuleDTO[] }) {
  const reorder = useModuleOrderMutation();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const enabled = modules.filter((module) => module.enabled);
  const enabledKeys = enabled.map((module) => module.key);

  const move = (key: string, toIndex: number) => {
    if (toIndex < 0 || toIndex >= enabledKeys.length || enabledKeys[toIndex] === key) return;
    reorder.mutate(
      mergeOrder(
        modules.map((module) => module.key),
        moveInList(enabledKeys, key, toIndex),
      ),
    );
  };

  const reset = () => {
    setDragging(null);
    setOver(null);
  };

  return (
    <GlassCard className="p-4">
      <h2 className="card-title text-lg font-semibold text-white">Ordem da barra lateral</h2>
      <p className="mt-1 text-sm text-gray-400">
        Arraste os módulos ou use as setas. O Dashboard fica sempre no topo.
      </p>
      <ol className="mt-4 max-w-xl space-y-2">
        <li className={clsx(row, 'border-white/5 text-gray-400')}>
          <LayoutDashboard size={20} className="ml-8" />
          <span className="flex-1 text-sm font-bold">Dashboard</span>
          <Badge>Fixo</Badge>
        </li>
        {enabled.map((module, index) => (
          <li
            key={module.key}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', module.key);
              setDragging(module.key);
            }}
            onDragOver={(event) => {
              if (!dragging) return;
              event.preventDefault();
              setOver(module.key);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (dragging) move(dragging, index);
              reset();
            }}
            onDragEnd={reset}
            className={clsx(
              row,
              'cursor-grab bg-white/[0.03] active:cursor-grabbing',
              over === module.key && dragging !== module.key ? 'border-accent' : 'border-white/10',
              dragging === module.key && 'opacity-50',
            )}
          >
            <GripVertical size={16} className="text-gray-400" />
            <ModuleIcon name={module.icon} size={20} className="text-gray-300" />
            <span className="flex-1 text-sm font-bold text-gray-100">{module.name}</span>
            <IconButton
              aria-label={`Subir ${module.name}`}
              disabled={index === 0}
              onClick={() => move(module.key, index - 1)}
            >
              <ArrowUp size={16} />
            </IconButton>
            <IconButton
              aria-label={`Descer ${module.name}`}
              disabled={index === enabled.length - 1}
              onClick={() => move(module.key, index + 1)}
            >
              <ArrowDown size={16} />
            </IconButton>
          </li>
        ))}
      </ol>
    </GlassCard>
  );
}
