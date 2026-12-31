'use client';

import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useListMutation } from '@/hooks/lists';
import { api } from '@/lib/api';
import type { ListItemDTO, ListType } from '@/types/lists';
import { LIST_TYPE_META } from './list-types';

export function ItemForm({
  item,
  type,
  onClose,
}: {
  item: ListItemDTO | null;
  type: ListType;
  onClose: () => void;
}) {
  return item ? <ItemEditor key={item.id} item={item} type={type} onClose={onClose} /> : null;
}

function ItemEditor({ item, type, onClose }: { item: ListItemDTO; type: ListType; onClose: () => void }) {
  const [title, setTitle] = useState(item.title);
  const [quantity, setQuantity] = useState(item.quantity ?? '');
  const [target, setTarget] = useState(item.target ? String(item.target) : '');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { id } = item;

  const update = useListMutation((body: Record<string, unknown>) =>
    api(`/api/list-items/${id}`, { method: 'PATCH', body }),
  );
  const remove = useListMutation(() => api(`/api/list-items/${id}`, { method: 'DELETE' }), 'Item excluído');

  const hasTarget = LIST_TYPE_META[type].hasTarget && item.children.length === 0;
  const onError = (err: Error) => setError(err.message);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    update.mutate(
      {
        title,
        ...(type === 'SHOPPING' && { quantity: quantity || null }),
        ...(hasTarget && { target: target ? Number(target) : null }),
      },
      { onSuccess: onClose, onError },
    );
  };

  return (
    <Modal open onClose={onClose} title="Editar item">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Item">
          <input
            className="field"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            required
            autoFocus
          />
        </Field>
        {type === 'SHOPPING' && (
          <Field label="Quantidade (opcional)">
            <input
              className="field"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              maxLength={30}
            />
          </Field>
        )}
        {hasTarget && (
          <Field label="Contar até (opcional)" hint="Para metas com contagem, como ler 12 livros">
            <input
              type="number"
              min={2}
              className="field"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>
        )}
        <div className="flex gap-2">
          <Button type="button" onClick={() => update.mutate({ move: 'up' }, { onError })}>
            <ArrowUp size={16} /> Subir
          </Button>
          <Button type="button" onClick={() => update.mutate({ move: 'down' }, { onError })}>
            <ArrowDown size={16} /> Descer
          </Button>
        </div>
        <FormError message={error} />
        <div className="flex flex-wrap justify-between gap-2 pt-1">
          <Button
            type="button"
            variant="danger"
            disabled={remove.isPending}
            onClick={() =>
              confirming ? remove.mutate(undefined, { onSuccess: onClose, onError }) : setConfirming(true)
            }
          >
            <Trash2 size={16} />
            {confirming ? 'Confirmar exclusão' : 'Excluir'}
          </Button>
          <div className="flex gap-2">
            <Button type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={update.isPending}>
              Salvar
            </Button>
          </div>
        </div>
        {confirming && item.children.length > 0 && (
          <p className="text-xs text-amber-300">Os {item.children.length} subitens também serão excluídos.</p>
        )}
      </form>
    </Modal>
  );
}
