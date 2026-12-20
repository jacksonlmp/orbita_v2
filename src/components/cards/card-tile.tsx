import clsx from 'clsx';
import { Pencil, Trash2, Wifi } from 'lucide-react';
import { IconButton } from '@/components/ui/button';
import { formatBRL } from '@/lib/money';
import type { CardDTO } from '@/types/cards';
import { brandLabel } from './brands';

export function CardTile({
  card,
  selected,
  onSelect,
  onEdit,
  onDelete,
}: {
  card: CardDTO;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const pct = Math.min(100, Math.round((card.usedCents / card.limitCents) * 100));
  return (
    <div
      onClick={onSelect}
      className={clsx(
        'glass cursor-pointer overflow-hidden p-5 transition',
        selected ? 'border-accent shadow-glow' : 'hover:bg-white/[0.07]',
      )}
    >
      <div
        className="-mx-5 -mt-5 mb-4 flex items-start justify-between px-5 py-4"
        style={{ background: `linear-gradient(135deg, ${card.color}cc, ${card.color}33)` }}
      >
        <div>
          <p className="text-lg font-semibold text-white">{card.name}</p>
          <p className="text-sm text-white/80">
            {brandLabel(card.brand)}
            {card.last4 ? ` · •••• ${card.last4}` : ''}
          </p>
        </div>
        <Wifi size={20} className="rotate-90 text-white/80" />
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-gray-400">Disponível</p>
          <p className="text-2xl font-bold text-white">{formatBRL(card.availableCents)}</p>
        </div>
        <div className="flex gap-0.5" onClick={(event) => event.stopPropagation()}>
          <IconButton aria-label={`Editar ${card.name}`} onClick={onEdit}>
            <Pencil size={15} />
          </IconButton>
          <IconButton aria-label={`Excluir ${card.name}`} onClick={onDelete}>
            <Trash2 size={15} />
          </IconButton>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={clsx(
            'h-full rounded-full',
            pct >= 90 ? 'bg-danger' : 'bg-gradient-to-r from-accent to-accent-violet',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between text-sm text-gray-400">
        <span>Usado {formatBRL(card.usedCents)}</span>
        <span>Limite {formatBRL(card.limitCents)}</span>
      </div>
      <p className="mt-3 border-t border-white/10 pt-3 text-sm text-gray-400">
        Fecha dia {card.closingDay} · Vence dia {card.dueDay}
      </p>
    </div>
  );
}
