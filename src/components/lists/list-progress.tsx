import { ProgressBar } from '@/components/projects/progress-bar';
import type { ListDTO } from '@/types/lists';
import { LIST_TYPE_META, listColor } from './list-types';

export function ListProgressLine({ list, hidePercent }: { list: ListDTO; hidePercent?: boolean }) {
  const { done, total, percent } = list.progress;
  return (
    <div>
      <div className="mb-2 flex justify-between gap-3 text-xs text-gray-400">
        <span>
          {total === 0 ? 'Sem itens' : `${done} de ${total} ${LIST_TYPE_META[list.type].doneLabel}`}
        </span>
        {!hidePercent && <span className="tabular-nums">{percent}%</span>}
      </div>
      <ProgressBar value={percent / 100} color={listColor(list)} />
    </div>
  );
}
