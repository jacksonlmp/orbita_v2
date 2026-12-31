'use client';

import { ListCard } from '@/components/lists/list-card';
import { LIST_GRID, ListsView } from '@/components/lists/lists-view';

export default function EstudosPage() {
  return (
    <ListsView
      title="Listas"
      subtitle="Estudos"
      type="STUDY"
      emptyText="Monte o roteiro de um curso com módulos e aulas, e continue de onde parou."
    >
      {(lists) => (
        <div className={LIST_GRID}>
          {[...lists]
            .sort((a, b) => Number(!a.next) - Number(!b.next))
            .map((list) => (
              <ListCard key={list.id} list={list}>
                {list.next && (
                  <div className="border-t border-white/10 pt-3">
                    <p className="text-xs text-gray-400">
                      Próximo{list.next.group ? ` · ${list.next.group}` : ''}
                    </p>
                    <p className="break-words font-medium text-gray-100">{list.next.title}</p>
                  </div>
                )}
              </ListCard>
            ))}
        </div>
      )}
    </ListsView>
  );
}
