'use client';

import { ExternalLink, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { PriorityPicker, TagPicker } from '@/components/todos/pickers';
import { useNotes, useProjectMutation } from '@/hooks/projects';
import { api } from '@/lib/api';
import type { BoardCardDTO, BoardColumnDTO } from '@/types/projects';

interface Draft {
  title: string;
  description: string;
  priority: number;
  dueDate: string;
  noteId: string;
  tagIds: string[];
  columnId: string;
}

const toDraft = (card: BoardCardDTO): Draft => ({
  title: card.title,
  description: card.description ?? '',
  priority: card.priority,
  dueDate: card.dueDate ?? '',
  noteId: card.noteId ?? '',
  tagIds: card.tags.map((tag) => tag.id),
  columnId: card.columnId,
});

export function CardModal({
  card,
  projectId,
  columns,
  onClose,
}: {
  card: BoardCardDTO | null;
  projectId: string;
  columns: BoardColumnDTO[];
  onClose: () => void;
}) {
  const { data: notes } = useNotes(projectId);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    setDraft(card ? toDraft(card) : null);
    setError(null);
    setConfirm(false);
  }, [card]);

  const save = useProjectMutation(
    async ({ id, value, previousColumn }: { id: string; value: Draft; previousColumn: string }) => {
      await api(`/api/projects/cards/${id}`, {
        method: 'PATCH',
        body: {
          title: value.title,
          description: value.description.trim() || null,
          priority: value.priority,
          dueDate: value.dueDate || null,
          noteId: value.noteId || null,
          tagIds: value.tagIds,
        },
      });
      if (value.columnId !== previousColumn) {
        await api('/api/projects/cards/move', {
          method: 'PUT',
          body: { cardId: id, columnId: value.columnId, index: 0 },
        });
      }
    },
    'Cartão atualizado',
  );
  const remove = useProjectMutation(
    (id: string) => api(`/api/projects/cards/${id}`, { method: 'DELETE' }),
    'Cartão excluído',
  );

  if (!card || !draft) return null;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    save.mutate(
      { id: card.id, value: draft, previousColumn: card.columnId },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <>
      <Modal open onClose={onClose} title="Cartão" size="lg">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Título">
            <input
              className="field"
              value={draft.title}
              maxLength={200}
              required
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
          </Field>
          <Field label="Descrição">
            <textarea
              className="field min-h-[110px] py-2.5"
              value={draft.description}
              maxLength={4000}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Coluna">
              <select
                className="field"
                value={draft.columnId}
                onChange={(event) => setDraft({ ...draft, columnId: event.target.value })}
              >
                {columns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Prazo">
              <input
                type="date"
                className="field"
                value={draft.dueDate}
                onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
              />
            </Field>
          </div>
          <div>
            <span className="label">Prioridade</span>
            <PriorityPicker
              value={draft.priority}
              onChange={(priority) => setDraft({ ...draft, priority })}
            />
          </div>
          <div>
            <span className="label">Etiquetas</span>
            <TagPicker value={draft.tagIds} onChange={(tagIds) => setDraft({ ...draft, tagIds })} />
          </div>
          <Field label="Nota vinculada">
            <div className="flex gap-2">
              <select
                className="field"
                value={draft.noteId}
                onChange={(event) => setDraft({ ...draft, noteId: event.target.value })}
              >
                <option value="">Nenhuma</option>
                {notes?.map((note) => (
                  <option key={note.id} value={note.id}>
                    {note.title}
                  </option>
                ))}
              </select>
              {draft.noteId && (
                <Link
                  href={`/projetos/brainstorming?note=${draft.noteId}`}
                  title="Abrir nota"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                >
                  <ExternalLink size={16} />
                </Link>
              )}
            </div>
          </Field>
          <FormError message={error} />
          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="danger" onClick={() => setConfirm(true)}>
              <Trash2 size={15} /> Excluir
            </Button>
            <div className="flex gap-2">
              <Button type="button" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={save.isPending || !draft.title.trim()}>
                Salvar
              </Button>
            </div>
          </div>
        </form>
      </Modal>
      <ConfirmDelete
        open={confirm}
        title="Excluir cartão"
        message={`Excluir "${card.title}"?`}
        pending={remove.isPending}
        onClose={() => setConfirm(false)}
        onConfirm={(onError) =>
          remove.mutate(card.id, {
            onSuccess: () => {
              setConfirm(false);
              onClose();
            },
            onError: (err) => onError(err.message),
          })
        }
      />
    </>
  );
}
