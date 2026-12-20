'use client';

import clsx from 'clsx';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useTags, useTodoMutation } from '@/hooks/todos';
import { api } from '@/lib/api';
import { TagChip } from './tag-chip';

const COLORS = ['#3B82F6', '#22C55E', '#8B5CF6', '#EF4444', '#F59E0B', '#06B6D4', '#EC4899', '#9CA3AF'];

export function TagManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: tags } = useTags();
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [error, setError] = useState<string | null>(null);

  const create = useTodoMutation(
    (payload: { name: string; color: string }) => api('/api/todos/tags', { method: 'POST', body: payload }),
    'Etiqueta criada',
  );
  const remove = useTodoMutation(
    (id: string) => api(`/api/todos/tags/${id}`, { method: 'DELETE' }),
    'Etiqueta excluída',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setError(null);
    create.mutate(
      { name, color },
      {
        onSuccess: () => setName(''),
        onError: (err) => setError(err.message),
      },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Etiquetas">
      <div className="space-y-5">
        <ul className="space-y-2">
          {tags?.length === 0 && <li className="text-sm text-gray-500">Nenhuma etiqueta criada.</li>}
          {tags?.map((tag) => (
            <li key={tag.id} className="flex items-center justify-between">
              <TagChip tag={tag} />
              <IconButton aria-label={`Excluir ${tag.name}`} onClick={() => remove.mutate(tag.id)}>
                <Trash2 size={15} />
              </IconButton>
            </li>
          ))}
        </ul>
        <form onSubmit={submit} className="space-y-3 border-t border-white/10 pt-4">
          <p className="label">Nova etiqueta</p>
          <input
            className="field"
            placeholder="Ex.: ACADEMIA"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={24}
            required
          />
          <div className="flex gap-2">
            {COLORS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={`Cor ${item}`}
                onClick={() => setColor(item)}
                className={clsx(
                  'h-7 w-7 rounded-full border-2 transition',
                  color === item ? 'border-white' : 'border-transparent opacity-70 hover:opacity-100',
                )}
                style={{ backgroundColor: item }}
              />
            ))}
          </div>
          <FormError message={error} />
          <div className="flex justify-between gap-2">
            <p className="self-center text-xs text-gray-500">Excluir uma etiqueta só a remove das tarefas.</p>
            <Button type="submit" variant="primary" disabled={create.isPending}>
              Adicionar
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
