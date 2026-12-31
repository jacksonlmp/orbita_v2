'use client';

import { Copy } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ListCard } from '@/components/lists/list-card';
import { LIST_GRID, ListsView } from '@/components/lists/lists-view';
import { Button } from '@/components/ui/button';
import { useListMutation } from '@/hooks/lists';
import { api } from '@/lib/api';
import type { ListDetailDTO } from '@/types/lists';

export default function ComprasPage() {
  const router = useRouter();
  const copy = useListMutation(
    (id: string) => api<ListDetailDTO>(`/api/lists/${id}/copy`, { method: 'POST' }),
    'Lista copiada, com os itens desmarcados',
  );

  return (
    <ListsView
      title="Listas"
      subtitle="Compras"
      type="SHOPPING"
      emptyText="Crie a lista do mercado e reaproveite no mês seguinte com um clique."
    >
      {(lists) => (
        <div className={LIST_GRID}>
          {lists.map((list) => (
            <ListCard key={list.id} list={list}>
              <Button
                disabled={copy.isPending}
                onClick={() =>
                  copy.mutate(list.id, { onSuccess: (saved) => router.push(`/listas/${saved.id}`) })
                }
              >
                <Copy size={16} /> Usar de novo
              </Button>
            </ListCard>
          ))}
        </div>
      )}
    </ListsView>
  );
}
