'use client';

import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Plus, Repeat, Tag } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { CheckCircle } from '@/components/todos/check-circle';
import { boardHeader } from '@/components/todos/day-label';
import { QuickAdd } from '@/components/todos/quick-add';
import { TagChip } from '@/components/todos/tag-chip';
import { TagManager } from '@/components/todos/tag-manager';
import { TaskModal } from '@/components/todos/task-modal';
import { addDays, eachDay } from '@/domain/todos/schedule';
import { useOccurrences, useTodoMutation, useToggleOccurrence } from '@/hooks/todos';
import { api } from '@/lib/api';
import { monthLong, todayISO } from '@/lib/dates';
import type { OccurrenceDTO } from '@/types/todos';

const COLUMNS = 7;

export default function EmBrevePage() {
  const today = todayISO();
  const [start, setStart] = useState(today);
  const end = addDays(start, COLUMNS - 1);
  const days = eachDay(start, end);
  const { data } = useOccurrences(start, end);
  const toggle = useToggleOccurrence();
  const move = useTodoMutation(
    ({ taskId, date }: { taskId: string; date: string }) =>
      api(`/api/todos/tasks/${taskId}`, { method: 'PATCH', body: { date } }),
    'Tarefa reagendada',
  );
  const [addingDay, setAddingDay] = useState<string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);

  const opened = data?.find((item) => item.key === openKey) ?? null;
  const byDay = (day: string) => (data ?? []).filter((item) => item.day === day);

  const drop = (day: string, event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(null);
    const taskId = event.dataTransfer.getData('text/plain');
    const item = (data ?? []).find((occurrence) => occurrence.taskId === taskId);
    if (item && item.repeatDays.length === 0 && item.day !== day) move.mutate({ taskId, date: day });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="TO DO"
        subtitle="Em Breve"
        action={
          <Button onClick={() => setTagsOpen(true)}>
            <Tag size={16} /> Etiquetas
          </Button>
        }
      />

      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <p className="text-lg font-semibold text-white">{monthLong(start)}</p>
        <div className="flex items-center gap-2">
          <IconButton
            aria-label="Semana anterior"
            onClick={() => setStart(addDays(start, -COLUMNS))}
            className="border border-white/10"
          >
            <ChevronLeft size={16} />
          </IconButton>
          <button
            onClick={() => setStart(today)}
            className="h-8 rounded-lg border border-white/10 px-3 text-sm font-medium text-gray-200 transition hover:bg-white/5"
          >
            Hoje
          </button>
          <IconButton
            aria-label="Próxima semana"
            onClick={() => setStart(addDays(start, COLUMNS))}
            className="border border-white/10"
          >
            <ChevronRight size={16} />
          </IconButton>
        </div>
      </div>

      <div className="grid auto-cols-[minmax(270px,1fr)] grid-flow-col gap-4 overflow-x-auto pb-3">
        {days.map((day) => {
          const items = byDay(day);
          return (
            <section
              key={day}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOver(day);
              }}
              onDragLeave={() => setDragOver((current) => (current === day ? null : current))}
              onDrop={(event) => drop(day, event)}
              className={clsx(
                'min-h-[320px] rounded-2xl p-2 transition',
                dragOver === day && 'bg-accent/10 ring-1 ring-accent/40',
              )}
            >
              <h3 className="mb-3 px-1 text-sm font-semibold text-gray-200">
                {boardHeader(day, today)}{' '}
                <span className="ml-1 font-normal text-gray-500">{items.length}</span>
              </h3>
              <div className="space-y-2.5">
                {items.map((item) => (
                  <BoardCard
                    key={item.key}
                    item={item}
                    onToggle={() => toggle.mutate(item)}
                    onOpen={() => setOpenKey(item.key)}
                  />
                ))}
              </div>
              <div className="mt-3">
                {addingDay === day ? (
                  <QuickAdd defaultDate={day} compact onClose={() => setAddingDay(null)} />
                ) : (
                  <button
                    onClick={() => setAddingDay(day)}
                    className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm text-gray-400 transition hover:text-white"
                  >
                    <Plus size={16} className="text-red-400" /> Adicionar tarefa
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <TaskModal occurrence={opened} onClose={() => setOpenKey(null)} />
      <TagManager open={tagsOpen} onClose={() => setTagsOpen(false)} />
    </div>
  );
}

function BoardCard({
  item,
  onToggle,
  onOpen,
}: {
  item: OccurrenceDTO;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const recurring = item.repeatDays.length > 0;
  return (
    <div
      role="button"
      tabIndex={0}
      draggable={!recurring}
      onDragStart={(event) => event.dataTransfer.setData('text/plain', item.taskId)}
      onClick={onOpen}
      onKeyDown={(event) => event.key === 'Enter' && onOpen()}
      className="flex cursor-pointer gap-2.5 rounded-xl border border-white/10 bg-white/[0.05] p-3 shadow-glass transition hover:bg-white/[0.08]"
    >
      <CheckCircle
        checked={item.completed}
        priority={item.priority}
        onToggle={onToggle}
        label={item.completed ? 'Reabrir tarefa' : 'Concluir tarefa'}
      />
      <div className="min-w-0 flex-1">
        <p className={clsx('text-sm', item.completed ? 'text-gray-500 line-through' : 'text-gray-100')}>
          {item.title}
        </p>
        {(recurring || item.tags.length > 0) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {recurring && <Repeat size={12} className="text-amber-400" aria-label="Recorrente" />}
            {item.tags.map((tag) => (
              <TagChip key={tag.id} tag={tag} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
