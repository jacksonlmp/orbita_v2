'use client';

import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { CARD_COLORS } from '@/components/cards/brands';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useListMutation } from '@/hooks/lists';
import { api } from '@/lib/api';
import { LIST_TYPES, type ListDetailDTO, type ListDTO, type ListType } from '@/types/lists';
import { LIST_TYPE_META } from './list-types';

export function ListForm({
  open,
  onClose,
  list,
  onSaved,
  defaultType = 'GOALS',
}: {
  open: boolean;
  onClose: () => void;
  list: ListDTO | null;
  onSaved?: (id: string) => void;
  defaultType?: ListType;
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState<ListType>('GOALS');
  const [color, setColor] = useState(CARD_COLORS[0]);
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(list?.name ?? '');
    setType(list?.type ?? defaultType);
    setColor(list?.color ?? CARD_COLORS[0]);
    setDueDate(list?.dueDate ?? '');
  }, [open, list, defaultType]);

  const save = useListMutation(
    (body: Record<string, unknown>) =>
      list
        ? api<ListDetailDTO>(`/api/lists/${list.id}`, { method: 'PATCH', body })
        : api<ListDetailDTO>('/api/lists', { method: 'POST', body }),
    list ? 'Lista atualizada' : 'Lista criada',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      { name, type, color, dueDate: LIST_TYPE_META[type].hasDueDate && dueDate ? dueDate : null },
      {
        onSuccess: (saved) => {
          onClose();
          onSaved?.(saved.id);
        },
        onError: (err) => setError(err.message),
      },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={list ? 'Editar lista' : 'Nova lista'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome">
          <input
            className="field"
            placeholder="Ex.: Metas para 2027"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
            autoFocus
          />
        </Field>
        <div>
          <span className="label">Tipo</span>
          <div className="grid grid-cols-2 gap-2">
            {LIST_TYPES.map((option) => {
              const { label, icon: Icon } = LIST_TYPE_META[option];
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={type === option}
                  onClick={() => setType(option)}
                  className={clsx(
                    'flex h-11 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition',
                    type === option
                      ? 'border-accent/60 bg-accent/15 text-white'
                      : 'border-white/10 bg-white/5 text-gray-400 hover:text-gray-100',
                  )}
                >
                  <Icon size={16} className="shrink-0" /> {label}
                </button>
              );
            })}
          </div>
        </div>
        {LIST_TYPE_META[type].hasDueDate && (
          <Field label="Prazo (opcional)">
            <input
              type="date"
              className="field"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
        )}
        <div>
          <span className="label">Cor</span>
          <div className="flex flex-wrap gap-2">
            {CARD_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={`Cor ${option}`}
                aria-pressed={color === option}
                onClick={() => setColor(option)}
                className="h-7 w-7 rounded-full border-2 transition"
                style={{ backgroundColor: option, borderColor: color === option ? '#fff' : 'transparent' }}
              />
            ))}
          </div>
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
