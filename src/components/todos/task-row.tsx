import clsx from 'clsx';
import { CalendarClock, Repeat } from 'lucide-react';
import { describeRepeat } from '@/domain/todos/schedule';
import { Countdown } from '@/components/ui/countdown';
import type { OccurrenceDTO } from '@/types/todos';
import { CheckCircle } from './check-circle';
import { shortDate } from './day-label';
import { TagChip } from './tag-chip';

export function TaskMeta({
  occurrence,
  showDate = false,
}: {
  occurrence: OccurrenceDTO;
  showDate?: boolean;
}) {
  const recurring = occurrence.repeatDays.length > 0;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
      {occurrence.priority < 4 && (
        <span className="text-xs font-medium text-gray-300" title="Prioridade">
          P{occurrence.priority}
        </span>
      )}
      {showDate && (
        <span className={clsx('text-xs', occurrence.overdue ? 'text-red-400' : 'text-gray-400')}>
          {shortDate(occurrence.day)}
        </span>
      )}
      {recurring && (
        <span
          className="flex items-center gap-1 text-xs text-amber-400"
          title={describeRepeat(occurrence.repeatDays)}
        >
          <Repeat size={12} /> {describeRepeat(occurrence.repeatDays)}
        </span>
      )}
      {occurrence.deadline &&
        (occurrence.completed ? (
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <CalendarClock size={12} /> Prazo {shortDate(occurrence.deadline)}
          </span>
        ) : (
          <Countdown date={occurrence.deadline} />
        ))}
      {occurrence.tags.map((tag) => (
        <TagChip key={tag.id} tag={tag} />
      ))}
    </div>
  );
}

export function TaskRow({
  occurrence,
  onToggle,
  onOpen,
}: {
  occurrence: OccurrenceDTO;
  onToggle: () => void;
  onOpen: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => event.key === 'Enter' && onOpen()}
      className="flex cursor-pointer gap-3 border-b border-white/10 px-1 py-4 transition hover:bg-white/[0.03]"
    >
      <CheckCircle
        checked={occurrence.completed}
        priority={occurrence.priority}
        onToggle={onToggle}
        label={occurrence.completed ? 'Reabrir tarefa' : 'Concluir tarefa'}
      />
      <div className="min-w-0 flex-1">
        <p
          className={clsx('text-base', occurrence.completed ? 'text-gray-400 line-through' : 'text-gray-100')}
        >
          {occurrence.title}
        </p>
        {occurrence.description && (
          <p className="mt-1 line-clamp-1 text-sm text-gray-400">{occurrence.description}</p>
        )}
        <TaskMeta occurrence={occurrence} showDate={occurrence.overdue && !occurrence.completed} />
      </div>
    </div>
  );
}
