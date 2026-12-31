import Link from 'next/link';
import type { ReactNode } from 'react';
import { Countdown } from '@/components/ui/countdown';
import { GlassCard } from '@/components/ui/glass-card';
import type { ListDTO } from '@/types/lists';
import { ListProgressLine } from './list-progress';
import { LIST_TYPE_META, listColor } from './list-types';

export function ListCard({ list, children }: { list: ListDTO; children?: ReactNode }) {
  const { label, icon: Icon } = LIST_TYPE_META[list.type];
  return (
    <GlassCard className="flex h-full flex-col gap-4 p-4 transition hover:bg-white/[0.07]">
      <Link href={`/listas/${list.id}`} className="flex flex-1 flex-col gap-4">
        <div className="flex items-start gap-3">
          <Icon size={24} className="mt-1 shrink-0" style={{ color: listColor(list) }} />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-white">{list.name}</p>
            <div className="flex flex-wrap items-center gap-x-3 text-xs text-gray-400">
              <span>{label}</span>
              {list.dueDate && list.progress.percent < 100 && <Countdown date={list.dueDate} />}
            </div>
          </div>
        </div>
        <div className="mt-auto">
          <ListProgressLine list={list} />
        </div>
      </Link>
      {children}
    </GlassCard>
  );
}
