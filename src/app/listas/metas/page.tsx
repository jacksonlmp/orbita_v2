'use client';

import { ListCard } from '@/components/lists/list-card';
import { LIST_GRID, ListsView } from '@/components/lists/lists-view';
import { Badge } from '@/components/ui/badge';
import { paceOf, type Pace } from '@/domain/lists/goals';
import { todayISO } from '@/lib/dates';
import type { ListDTO } from '@/types/lists';

const PACES: Record<NonNullable<Pace>, { label: string; tone: 'ok' | 'warn' | 'danger' | 'info' }> = {
  done: { label: 'Alcançada', tone: 'ok' },
  onTrack: { label: 'No ritmo', tone: 'info' },
  behind: { label: 'Abaixo do ritmo', tone: 'warn' },
  late: { label: 'Prazo vencido', tone: 'danger' },
};

const yearOf = (list: ListDTO) => list.dueDate?.slice(0, 4) ?? 'Sem prazo';

const average = (lists: ListDTO[]) =>
  Math.floor(lists.reduce((sum, list) => sum + list.progress.percent, 0) / lists.length);

export default function MetasPage() {
  const today = todayISO();
  return (
    <ListsView
      title="Listas"
      subtitle="Metas"
      type="GOALS"
      emptyText="Crie uma lista de metas com prazo, como Metas para 2027."
    >
      {(lists) =>
        [...new Set(lists.map(yearOf))].sort().map((year) => {
          const group = lists.filter((list) => yearOf(list) === year);
          return (
            <section key={year} className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 className="text-2xl font-bold text-white">{year}</h2>
                <p className="text-sm tabular-nums text-gray-400">{average(group)}% do caminho</p>
              </div>
              <div className={LIST_GRID}>
                {group.map((list) => {
                  const pace = paceOf(list, today);
                  return (
                    <ListCard key={list.id} list={list}>
                      {pace && (
                        <div>
                          <Badge tone={PACES[pace].tone}>{PACES[pace].label}</Badge>
                        </div>
                      )}
                    </ListCard>
                  );
                })}
              </div>
            </section>
          );
        })
      }
    </ListsView>
  );
}
