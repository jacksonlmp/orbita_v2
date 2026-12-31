'use client';

import clsx from 'clsx';
import { Check, Minus, Pencil, Plus } from 'lucide-react';
import { IconButton } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { ListItemDTO } from '@/types/lists';

export function ItemRow({
  item,
  color,
  overline,
  nested,
  onUpdate,
  onEdit,
  onAddChild,
}: {
  item: ListItemDTO;
  color: string;
  overline?: string;
  nested?: boolean;
  onUpdate: (body: { done?: boolean; current?: number }) => void;
  onEdit: () => void;
  onAddChild?: () => void;
}) {
  const childrenDone = item.children.filter((child) => child.done).length;

  return (
    <div className={clsx('flex items-start gap-3 py-2', nested && 'pl-8')}>
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        aria-label={item.title}
        onClick={() => onUpdate({ done: !item.done })}
        className={clsx(
          'group mt-1 flex h-5 w-5 shrink-0 items-center justify-center border-2 transition',
          nested ? 'rounded' : 'rounded-full',
        )}
        style={{ borderColor: color, backgroundColor: item.done ? color : 'transparent' }}
      >
        <Check
          size={12}
          strokeWidth={3}
          className={item.done ? 'text-black/70' : 'text-transparent group-hover:text-white/70'}
        />
      </button>
      <div className="min-w-0 flex-1">
        {overline && <p className="text-xs text-gray-400">{overline}</p>}
        <p
          className={clsx(
            'break-words',
            !nested && 'font-medium',
            item.done ? 'text-gray-400 line-through' : 'text-gray-100',
          )}
        >
          {item.title}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {item.children.length > 0 && (
            <span className="text-xs text-gray-400">
              {childrenDone} de {item.children.length}
            </span>
          )}
          {item.quantity && <Badge>{item.quantity}</Badge>}
          {item.target && (
            <div className="flex items-center gap-1">
              <IconButton
                aria-label="Diminuir contagem"
                disabled={item.current === 0}
                onClick={() => onUpdate({ current: item.current - 1 })}
              >
                <Minus size={16} />
              </IconButton>
              <span className="min-w-14 text-center text-sm font-semibold tabular-nums text-white">
                {item.current}/{item.target}
              </span>
              <IconButton
                aria-label="Aumentar contagem"
                disabled={item.current === item.target}
                onClick={() => onUpdate({ current: item.current + 1 })}
              >
                <Plus size={16} />
              </IconButton>
              <span className="ml-2 hidden h-2 w-24 overflow-hidden rounded-full bg-white/10 sm:block">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${(item.current / item.target) * 100}%`, backgroundColor: color }}
                />
              </span>
            </div>
          )}
        </div>
      </div>
      {onAddChild && (
        <IconButton
          aria-label={`Adicionar subitem em ${item.title}`}
          title="Adicionar subitem"
          onClick={onAddChild}
        >
          <Plus size={16} />
        </IconButton>
      )}
      <IconButton aria-label={`Editar ${item.title}`} title="Editar" onClick={onEdit}>
        <Pencil size={16} />
      </IconButton>
    </div>
  );
}
