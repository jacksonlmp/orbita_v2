'use client';

import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useTodoMutation, useToggleOccurrence } from '@/hooks/todos';
import { api } from '@/lib/api';
import type { OccurrenceDTO, TaskInput } from '@/types/todos';
import { CheckCircle } from './check-circle';
import { PriorityPicker, RepeatPicker, TagPicker } from './pickers';

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/10 py-3.5 last:border-b-0">
      <p className="mb-2 text-sm font-semibold text-gray-300">{label}</p>
      {children}
    </div>
  );
}

export function TaskModal({
  occurrence,
  onClose,
}: {
  occurrence: OccurrenceDTO | null;
  onClose: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState(4);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!occurrence) return;
    setError(null);
    setTitle(occurrence.title);
    setDescription(occurrence.description ?? '');
    setDate(occurrence.date);
    setDeadline(occurrence.deadline ?? '');
    setPriority(occurrence.priority);
    setTagIds(occurrence.tags.map((tag) => tag.id));
    setRepeatDays(occurrence.repeatDays);
    setDone(occurrence.completed);
  }, [occurrence]);

  const toggle = useToggleOccurrence();
  const save = useTodoMutation(
    (payload: TaskInput) => api(`/api/todos/tasks/${occurrence?.taskId}`, { method: 'PATCH', body: payload }),
    'Tarefa atualizada',
  );
  const remove = useTodoMutation<void>(
    () => api(`/api/todos/tasks/${occurrence?.taskId}`, { method: 'DELETE' }),
    'Tarefa excluída',
  );

  if (!occurrence) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (deadline && deadline < date) return setError('O prazo não pode ser anterior à data da tarefa');
    save.mutate(
      {
        title,
        description: description.trim() === '' ? null : description,
        date,
        deadline: deadline === '' ? null : deadline,
        priority,
        tagIds,
        repeatDays,
      },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <>
      <Modal open onClose={onClose} title="Tarefa" size="xl">
        <form onSubmit={submit} className="grid gap-6 md:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="pt-2">
                <CheckCircle
                  checked={done}
                  priority={priority}
                  label={done ? 'Reabrir tarefa' : 'Concluir tarefa'}
                  onToggle={() => {
                    setDone(!done);
                    toggle.mutate({ ...occurrence, completed: done });
                  }}
                />
              </div>
              <input
                className="w-full bg-transparent text-2xl font-bold text-white outline-none placeholder:text-gray-600"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Nome da tarefa"
                maxLength={200}
                required
              />
            </div>
            <textarea
              className="field h-40 resize-none py-3"
              placeholder="Descrição"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={4000}
            />
            <FormError message={error} />
            <div className="flex items-center justify-between gap-2 pt-1">
              <Button type="button" variant="danger" onClick={() => setDeleting(true)}>
                <Trash2 size={16} /> Excluir
              </Button>
              <div className="flex gap-2">
                <Button type="button" onClick={onClose}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={save.isPending || !title.trim()}>
                  Salvar
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/20 px-4">
            <Section label={repeatDays.length > 0 ? 'Data (início)' : 'Data'}>
              <input
                type="date"
                className="field"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </Section>
            <Section label="Prazo">
              <div className="flex gap-2">
                <input
                  type="date"
                  className="field"
                  value={deadline}
                  min={date}
                  onChange={(e) => setDeadline(e.target.value)}
                />
                {deadline && (
                  <Button type="button" onClick={() => setDeadline('')}>
                    Limpar
                  </Button>
                )}
              </div>
            </Section>
            <Section label="Prioridade">
              <PriorityPicker value={priority} onChange={setPriority} />
            </Section>
            <Section label="Etiquetas">
              <TagPicker value={tagIds} onChange={setTagIds} />
            </Section>
            <Section label="Repetir">
              <RepeatPicker value={repeatDays} onChange={setRepeatDays} />
            </Section>
          </div>
        </form>
      </Modal>
      <ConfirmDelete
        open={deleting}
        title="Excluir tarefa"
        message={
          repeatDays.length > 0
            ? `Excluir "${occurrence.title}" remove a tarefa recorrente de todos os dias, inclusive o histórico de conclusões.`
            : `Excluir "${occurrence.title}"? Esta ação não pode ser desfeita.`
        }
        pending={remove.isPending}
        onClose={() => setDeleting(false)}
        onConfirm={(onError) =>
          remove.mutate(undefined, {
            onSuccess: () => {
              setDeleting(false);
              onClose();
            },
            onError: (err) => onError(err.message),
          })
        }
      />
    </>
  );
}
