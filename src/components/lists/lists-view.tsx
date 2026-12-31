'use client';

import { ListTodo, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { useLists } from '@/hooks/lists';
import type { ListDTO, ListType } from '@/types/lists';
import { ListForm } from './list-form';
import { LIST_TYPE_META } from './list-types';

export const LIST_GRID = 'grid gap-4 md:grid-cols-2 xl:grid-cols-3';

export function ListsView({
  title,
  subtitle,
  type,
  emptyText,
  children,
}: {
  title: string;
  subtitle: string;
  type?: ListType;
  emptyText: string;
  children: (lists: ListDTO[]) => ReactNode;
}) {
  const router = useRouter();
  const { data, error } = useLists();
  const [creating, setCreating] = useState(false);
  const lists = data?.filter((list) => !type || list.type === type);
  const Icon = type ? LIST_TYPE_META[type].icon : ListTodo;

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={subtitle}
        action={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus size={16} /> Nova lista
          </Button>
        }
      />

      {error && <p className="text-sm text-danger">{error.message}</p>}

      {lists?.length === 0 && (
        <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
          <Icon size={32} className="text-gray-400" />
          <p className="text-lg font-semibold text-white">Nenhuma lista ainda</p>
          <p className="max-w-sm text-gray-400">{emptyText}</p>
        </GlassCard>
      )}

      {lists && lists.length > 0 && children(lists)}

      <ListForm
        open={creating}
        onClose={() => setCreating(false)}
        list={null}
        defaultType={type}
        onSaved={(id) => router.push(`/listas/${id}`)}
      />
    </div>
  );
}
