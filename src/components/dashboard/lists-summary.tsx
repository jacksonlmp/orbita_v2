import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ListProgressLine } from '@/components/lists/list-progress';
import { LIST_TYPE_META } from '@/components/lists/list-types';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import type { ListDTO } from '@/types/lists';

export function ListsSummary({ lists }: { lists: ListDTO[] | undefined }) {
  const open = (lists ?? [])
    .filter((list) => list.progress.total === 0 || list.progress.done < list.progress.total)
    .sort((a, b) => Number(b.type === 'GOALS') - Number(a.type === 'GOALS'));

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Listas"
        subtitle="Em andamento"
        action={
          <Link href="/listas" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {lists && open.length === 0 && (
        <p className="py-6 text-center text-sm text-gray-400">Nenhuma lista em andamento.</p>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-x-8 gap-y-4">
        {open.slice(0, 4).map((list) => {
          const Icon = LIST_TYPE_META[list.type].icon;
          return (
            <li key={list.id}>
              <Link href={`/listas/${list.id}`} className="block">
                <p className="mb-2 flex items-center gap-2 text-gray-100">
                  <Icon size={16} className="shrink-0" style={{ color: list.color }} />
                  <span className="truncate">{list.name}</span>
                </p>
                <ListProgressLine list={list} />
              </Link>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
