'use client';

import { ArrowLeft, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { AddItem } from '@/components/lists/add-item';
import { Celebration } from '@/components/lists/celebration';
import { ItemForm } from '@/components/lists/item-form';
import { ItemRow } from '@/components/lists/item-row';
import { ListForm } from '@/components/lists/list-form';
import { ListProgressLine } from '@/components/lists/list-progress';
import { LIST_TYPE_META, listColor } from '@/components/lists/list-types';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { Countdown } from '@/components/ui/countdown';
import { GlassCard } from '@/components/ui/glass-card';
import { useList, useListMutation } from '@/hooks/lists';
import { api } from '@/lib/api';
import { formatDateBR } from '@/lib/dates';
import type { ListItemDTO } from '@/types/lists';

const findItem = (items: ListItemDTO[], id: string | null): ListItemDTO | null =>
  items.flatMap((item) => [item, ...item.children]).find((item) => item.id === id) ?? null;

export default function ListaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: list, error } = useList(id);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);

  const update = useListMutation(
    ({ itemId, ...body }: { itemId: string; done?: boolean; current?: number }) =>
      api(`/api/list-items/${itemId}`, { method: 'PATCH', body }),
  );
  const reset = useListMutation(() => api(`/api/lists/${id}/reset`, { method: 'POST' }), 'Itens desmarcados');
  const remove = useListMutation(() => api(`/api/lists/${id}`, { method: 'DELETE' }), 'Lista excluída');

  if (error && !list) return <p className="text-sm text-danger">{error.message}</p>;
  if (!list) return <GlassCard className="h-40 animate-pulse" />;

  const { label, icon: Icon } = LIST_TYPE_META[list.type];
  const shopping = list.type === 'SHOPPING';
  const groups = shopping
    ? [
        { title: 'Para comprar', items: list.items.filter((item) => !item.done) },
        { title: 'No carrinho', items: list.items.filter((item) => item.done) },
      ].filter((group) => group.items.length > 0)
    : [{ title: null, items: list.items }];

  const row = (item: ListItemDTO, overline?: string, nested?: boolean) => (
    <ItemRow
      item={item}
      color={listColor(list)}
      overline={overline}
      nested={nested}
      onUpdate={(body) => update.mutate({ itemId: item.id, ...body })}
      onEdit={() => setEditingItem(item.id)}
      onAddChild={nested ? undefined : () => setAddingTo(addingTo === item.id ? null : item.id)}
    />
  );

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link href="/listas" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white">
        <ArrowLeft size={16} /> Todas as listas
      </Link>

      <GlassCard className="space-y-4 p-4">
        <div className="flex items-start gap-3">
          <Icon size={32} className="mt-1 shrink-0" style={{ color: listColor(list) }} />
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-2xl font-bold text-white">{list.name}</h1>
            <div className="flex flex-wrap items-center gap-x-3 text-sm text-gray-400">
              <span>{label}</span>
              {list.dueDate && <span>até {formatDateBR(list.dueDate)}</span>}
              {list.dueDate && list.progress.percent < 100 && <Countdown date={list.dueDate} />}
            </div>
          </div>
          <IconButton aria-label="Editar lista" onClick={() => setEditing(true)}>
            <Pencil size={16} />
          </IconButton>
          <IconButton aria-label="Excluir lista" onClick={() => setDeleting(true)}>
            <Trash2 size={16} />
          </IconButton>
        </div>
        {list.type === 'GOALS' && (
          <p className="text-3xl font-bold tabular-nums text-white">
            {list.progress.percent}%<span className="ml-2 text-sm font-normal text-gray-400">do caminho</span>
          </p>
        )}
        <ListProgressLine list={list} hidePercent={list.type === 'GOALS'} />
        {shopping && list.progress.done > 0 && (
          <Button onClick={() => reset.mutate(undefined)} disabled={reset.isPending}>
            <RotateCcw size={16} /> Desmarcar tudo
          </Button>
        )}
      </GlassCard>

      <GlassCard className="space-y-4 p-4">
        <AddItem listId={list.id} type={list.type} />

        {list.items.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-400">
            Nenhum item ainda. Escreva acima e aperte Enter.
          </p>
        )}

        {groups.map((group) => (
          <section key={group.title ?? 'items'}>
            {group.title && (
              <h2 className="border-b border-white/10 pb-2 text-sm font-semibold text-gray-300">
                {group.title} · {group.items.length}
              </h2>
            )}
            <ul className="divide-y divide-white/5">
              {group.items.map((item) => (
                <li key={item.id} className="py-1">
                  {row(
                    item,
                    list.type === 'STUDY' && item.children.length > 0
                      ? `Módulo ${list.items.indexOf(item) + 1}`
                      : undefined,
                  )}
                  {item.children.map((child) => (
                    <div key={child.id}>{row(child, undefined, true)}</div>
                  ))}
                  {addingTo === item.id && (
                    <div className="py-2 pl-8">
                      <AddItem
                        listId={list.id}
                        type={list.type}
                        parentId={item.id}
                        onClose={() => setAddingTo(null)}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </GlassCard>

      <Celebration
        key={list.id}
        percent={list.progress.percent}
        message={list.type === 'GOALS' ? 'Todas as metas alcançadas!' : `${list.name}: tudo concluído!`}
      />
      <ItemForm
        item={findItem(list.items, editingItem)}
        type={list.type}
        onClose={() => setEditingItem(null)}
      />
      <ListForm open={editing} onClose={() => setEditing(false)} list={list} />
      <ConfirmDelete
        open={deleting}
        title="Excluir lista"
        message={`Excluir "${list.name}" e todos os itens dela? Esta ação não pode ser desfeita.`}
        pending={remove.isPending}
        onClose={() => setDeleting(false)}
        onConfirm={(onError) =>
          remove.mutate(undefined, {
            onSuccess: () => router.push('/listas'),
            onError: (err) => onError(err.message),
          })
        }
      />
    </div>
  );
}
