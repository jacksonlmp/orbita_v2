'use client';

import { ListCard } from '@/components/lists/list-card';
import { LIST_GRID, ListsView } from '@/components/lists/lists-view';

export default function ListasPage() {
  return (
    <ListsView
      title="Listas"
      subtitle="Visão Geral"
      emptyText="Crie a primeira: suas metas do ano, a lista do mercado ou o roteiro de um curso."
    >
      {(lists) => (
        <div className={LIST_GRID}>
          {lists.map((list) => (
            <ListCard key={list.id} list={list} />
          ))}
        </div>
      )}
    </ListsView>
  );
}
