import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CheckCircle } from '@/components/todos/check-circle';
import { TagChip } from '@/components/todos/tag-chip';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { addDays } from '@/domain/todos/schedule';
import type { OccurrenceDTO } from '@/types/todos';

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`mt-1 text-lg font-bold ${tone ?? 'text-white'}`}>{value}</p>
    </div>
  );
}

export function TodoSummary({
  items,
  today,
  onToggle,
}: {
  items: OccurrenceDTO[] | undefined;
  today: string;
  onToggle: (item: OccurrenceDTO) => void;
}) {
  const list = items ?? [];
  const tomorrow = addDays(today, 1);
  const overdue = list.filter((item) => !item.completed && item.day < today);
  const pending = list.filter((item) => !item.completed && item.day === today);
  const done = list.filter((item) => item.completed && item.day === today);
  const upcoming = list.filter((item) => item.day === tomorrow && !item.completed);
  const focus = [...overdue, ...pending].slice(0, 5);

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="TO DO"
        subtitle="Tarefas de hoje"
        action={
          <Link href="/todos" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {items && list.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">Nada para hoje. Aproveite o dia!</p>
      ) : (
        <div className="grid gap-x-12 gap-y-4 [@container(min-width:46rem)]:grid-cols-[1fr_1.6fr]">
          <div className="grid grid-cols-2 content-start gap-4">
            <Stat label="Pendentes hoje" value={pending.length} />
            <Stat
              label="Atrasadas"
              value={overdue.length}
              tone={overdue.length > 0 ? 'text-red-300' : undefined}
            />
            <Stat label="Concluídas hoje" value={done.length} tone="text-green-300" />
            <Stat label="Amanhã" value={upcoming.length} />
          </div>
          <ul className="space-y-3">
            {focus.length === 0 && <li className="text-sm text-gray-400">Tudo em dia por hoje.</li>}
            {focus.map((item) => (
              <li key={item.key} className="flex items-start gap-3">
                <CheckCircle
                  checked={item.completed}
                  priority={item.priority}
                  onToggle={() => onToggle(item)}
                  label="Concluir tarefa"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-gray-100">{item.title}</p>
                  {(item.tags.length > 0 || item.day < today) && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {item.day < today && <span className="text-xs text-red-400">Atrasada</span>}
                      {item.tags.map((tag) => (
                        <TagChip key={tag.id} tag={tag} />
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </GlassCard>
  );
}
