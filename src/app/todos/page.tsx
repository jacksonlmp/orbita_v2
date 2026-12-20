'use client';

import { CheckCircle2, Plus, Tag } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { QuickAdd } from '@/components/todos/quick-add';
import { TagManager } from '@/components/todos/tag-manager';
import { TaskModal } from '@/components/todos/task-modal';
import { TaskRow } from '@/components/todos/task-row';
import { longDay } from '@/components/todos/day-label';
import { useOccurrences, useToggleOccurrence } from '@/hooks/todos';
import { todayISO } from '@/lib/dates';
import type { OccurrenceDTO } from '@/types/todos';

export default function HojePage() {
  const today = todayISO();
  const { data } = useOccurrences(today, today, true);
  const toggle = useToggleOccurrence();
  const [adding, setAdding] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const { overdue, pending, completed } = useMemo(() => {
    const items = data ?? [];
    return {
      overdue: items.filter((item) => !item.completed && item.day < today),
      pending: items.filter((item) => !item.completed && item.day === today),
      completed: items.filter((item) => item.completed),
    };
  }, [data, today]);

  const opened = data?.find((item) => item.key === openKey) ?? null;
  const count = overdue.length + pending.length;
  const renderRows = (items: OccurrenceDTO[]) =>
    items.map((item) => (
      <TaskRow
        key={item.key}
        occurrence={item}
        onToggle={() => toggle.mutate(item)}
        onOpen={() => setOpenKey(item.key)}
      />
    ));

  return (
    <div className="space-y-4">
      <PageHeader
        title="TO DO"
        subtitle="Hoje"
        action={
          <Button onClick={() => setTagsOpen(true)}>
            <Tag size={16} /> Etiquetas
          </Button>
        }
      />

      <GlassCard className="mx-auto max-w-4xl p-6">
        <p className="text-sm text-gray-500">{longDay(today)}</p>
        <p className="mt-1 flex items-center gap-2 text-base text-gray-300">
          <CheckCircle2 size={17} className="text-gray-400" /> {count} {count === 1 ? 'tarefa' : 'tarefas'}
        </p>

        <div className="mt-4">
          {overdue.length > 0 && (
            <>
              <p className="mt-2 border-b border-white/10 pb-2 text-sm font-semibold text-red-400">
                Atrasadas · {overdue.length}
              </p>
              {renderRows(overdue)}
              {pending.length > 0 && (
                <p className="mt-4 border-b border-white/10 pb-2 text-sm font-semibold text-gray-300">
                  Hoje · {pending.length}
                </p>
              )}
            </>
          )}
          {renderRows(pending)}

          {data && count === 0 && !adding && (
            <p className="py-10 text-center text-gray-500">Nada para hoje. Aproveite o dia! 🎉</p>
          )}

          <div className="mt-4">
            {adding ? (
              <QuickAdd defaultDate={today} onClose={() => setAdding(false)} />
            ) : (
              <button
                onClick={() => setAdding(true)}
                className="flex items-center gap-2 rounded-lg px-1 py-2 text-base text-gray-400 transition hover:text-white"
              >
                <Plus size={18} className="text-red-400" /> Adicionar tarefa
              </button>
            )}
          </div>

          {completed.length > 0 && (
            <>
              <p className="mt-6 border-b border-white/10 pb-2 text-sm font-semibold text-gray-400">
                Concluídas · {completed.length}
              </p>
              {renderRows(completed)}
            </>
          )}
        </div>
      </GlassCard>

      <TaskModal occurrence={opened} onClose={() => setOpenKey(null)} />
      <TagManager open={tagsOpen} onClose={() => setTagsOpen(false)} />
    </div>
  );
}
