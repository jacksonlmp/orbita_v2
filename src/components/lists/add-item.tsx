'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useListMutation } from '@/hooks/lists';
import { api } from '@/lib/api';
import type { ListType } from '@/types/lists';
import { LIST_TYPE_META } from './list-types';

export function AddItem({
  listId,
  type,
  parentId,
  onClose,
}: {
  listId: string;
  type: ListType;
  parentId?: string;
  onClose?: () => void;
}) {
  const [title, setTitle] = useState('');
  const [quantity, setQuantity] = useState('');
  const meta = LIST_TYPE_META[type];
  const label = parentId ? meta.subPlaceholder : meta.placeholder;

  const add = useListMutation((body: Record<string, unknown>) =>
    api(`/api/lists/${listId}/items`, { method: 'POST', body }),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || add.isPending) return;
    add.mutate(
      {
        title,
        parentId: parentId ?? null,
        quantity: type === 'SHOPPING' ? quantity || null : null,
      },
      {
        onSuccess: () => {
          setTitle('');
          setQuantity('');
        },
      },
    );
  };

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => event.key === 'Escape' && onClose?.()}
      className="flex flex-wrap gap-2"
    >
      <input
        className="field min-w-48 flex-1 basis-full sm:basis-0"
        aria-label={label}
        placeholder={label}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={200}
        autoFocus={Boolean(parentId)}
      />
      {type === 'SHOPPING' && (
        <input
          className="field !w-28"
          aria-label="Quantidade"
          placeholder="Qtd."
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          maxLength={30}
        />
      )}
      <Button type="submit" variant="primary" className="h-11" disabled={add.isPending}>
        <Plus size={16} /> Adicionar
      </Button>
    </form>
  );
}
