'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { PriorityPicker, RepeatPicker, TagPicker } from './pickers';
import { useTodoMutation } from '@/hooks/todos';
import { api } from '@/lib/api';
import type { TaskInput } from '@/types/todos';

export function QuickAdd({
  defaultDate,
  onClose,
  compact = false,
}: {
  defaultDate: string;
  onClose: () => void;
  compact?: boolean;
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [priority, setPriority] = useState(4);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const create = useTodoMutation(
    (payload: TaskInput) => api('/api/todos/tasks', { method: 'POST', body: payload }),
    'Tarefa adicionada',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    create.mutate(
      { title, description: null, date, deadline: null, priority, tagIds, repeatDays },
      {
        onSuccess: onClose,
      },
    );
  };

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"
    >
      <input
        ref={inputRef}
        className="w-full bg-transparent px-1 py-1.5 text-base text-gray-100 outline-none placeholder:text-gray-500"
        placeholder="Nome da tarefa"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={200}
      />
      <div className="mt-3 space-y-3">
        <div className={compact ? 'space-y-2' : 'grid gap-3 sm:grid-cols-2'}>
          <div>
            <p className="mb-1 text-xs text-gray-400">Data</p>
            <input
              type="date"
              className="field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div>
            <p className="mb-1 text-xs text-gray-400">Repetir</p>
            <RepeatPicker value={repeatDays} onChange={setRepeatDays} />
          </div>
        </div>
        <div>
          <p className="mb-1 text-xs text-gray-400">Prioridade</p>
          <PriorityPicker value={priority} onChange={setPriority} />
        </div>
        <div>
          <p className="mb-1 text-xs text-gray-400">Etiquetas</p>
          <TagPicker value={tagIds} onChange={setTagIds} />
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" disabled={create.isPending || !title.trim()}>
          Adicionar tarefa
        </Button>
      </div>
    </form>
  );
}
