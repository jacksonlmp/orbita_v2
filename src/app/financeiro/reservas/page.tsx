'use client';

import { ArrowDownToLine, ArrowUpFromLine, History, Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MovementChart } from '@/components/reserves/movement-chart';
import { MovementDialog, type MovementTarget } from '@/components/reserves/movement-dialog';
import { ReserveForm } from '@/components/reserves/reserve-form';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';
import { StatTile } from '@/components/ui/stat-tile';
import { useFinanceMutation } from '@/hooks/finance';
import { useReserves } from '@/hooks/reserves';
import { api } from '@/lib/api';
import { formatDateBR } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { ReserveDTO } from '@/types/finance';

export default function ReservasPage() {
  const { data: reserves, isLoading } = useReserves();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ReserveDTO | null>(null);
  const [movement, setMovement] = useState<MovementTarget | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ReserveDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = useFinanceMutation(
    (id: string) => api(`/api/reserves/${id}`, { method: 'DELETE' }),
    'Caixinha excluída',
  );
  const removeMovement = useFinanceMutation(
    ({ reserveId, id }: { reserveId: string; id: string }) =>
      api(`/api/reserves/${reserveId}/movements/${id}`, { method: 'DELETE' }),
    'Movimentação excluída',
  );

  const history = reserves?.find((reserve) => reserve.id === historyId) ?? null;
  const total = reserves?.reduce((sum, reserve) => sum + reserve.balanceCents, 0) ?? 0;

  const openForm = (reserve: ReserveDTO | null) => {
    setEditing(reserve);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Financeiro" subtitle="Reservas" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatTile icon={<PiggyBank size={22} />} label="Total guardado" value={formatBRL(total)} />
        <Button variant="primary" onClick={() => openForm(null)}>
          <Plus size={17} /> Nova caixinha
        </Button>
      </div>

      {!isLoading && reserves?.length === 0 && (
        <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-accent">
            <PiggyBank size={26} />
          </div>
          <p className="text-lg font-semibold text-white">Nenhuma caixinha cadastrada</p>
          <p className="max-w-sm text-gray-400">
            Crie uma caixinha, diga em qual banco o dinheiro está e faça depósitos para guardar.
          </p>
        </GlassCard>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reserves?.map((reserve) => (
          <GlassCard key={reserve.id} className="space-y-4 p-5">
            <div className="flex items-start gap-3">
              <span
                className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: reserve.color }}
              />
              <button
                type="button"
                onClick={() => setHistoryId(reserve.id)}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block truncate font-semibold text-white">{reserve.name}</span>
                <span className="block truncate text-xs text-gray-400">
                  {reserve.bank} · {reserve.category?.name ?? 'Sem categoria'}
                </span>
              </button>
              <IconButton
                aria-label={`Histórico de ${reserve.name}`}
                onClick={() => setHistoryId(reserve.id)}
              >
                <History size={15} />
              </IconButton>
              <IconButton aria-label={`Editar ${reserve.name}`} onClick={() => openForm(reserve)}>
                <Pencil size={15} />
              </IconButton>
              <IconButton aria-label={`Excluir ${reserve.name}`} onClick={() => setDeleting(reserve)}>
                <Trash2 size={15} />
              </IconButton>
            </div>
            <button
              type="button"
              aria-label={`Abrir ${reserve.name}`}
              onClick={() => setHistoryId(reserve.id)}
              className="block text-2xl font-bold tabular-nums text-white"
            >
              {formatBRL(reserve.balanceCents)}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="primary" onClick={() => setMovement({ reserve, kind: 'DEPOSIT' })}>
                <ArrowDownToLine size={16} /> Depositar
              </Button>
              <Button
                disabled={reserve.balanceCents <= 0}
                onClick={() => setMovement({ reserve, kind: 'WITHDRAW' })}
              >
                <ArrowUpFromLine size={16} /> Resgatar
              </Button>
            </div>
          </GlassCard>
        ))}
      </div>

      <ReserveForm open={formOpen} reserve={editing} onClose={() => setFormOpen(false)} />
      <MovementDialog target={movement} onClose={() => setMovement(null)} />

      <Modal
        open={history !== null}
        onClose={() => {
          setHistoryId(null);
          setError(null);
        }}
        title={history ? `Histórico · ${history.name}` : 'Histórico'}
        size="lg"
      >
        {history && (
          <div className="space-y-3">
            {history.movements.length > 0 && <MovementChart movements={history.movements} />}
            <ul className="divide-y divide-white/5">
              {history.movements.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="text-gray-400">{formatDateBR(item.date)}</span>
                  <span className="flex-1 text-gray-200">
                    {item.kind === 'DEPOSIT' ? 'Depósito' : 'Resgate'}
                  </span>
                  <span className="font-semibold tabular-nums text-white">
                    {item.kind === 'DEPOSIT' ? '+ ' : '- '}
                    {formatBRL(item.amountCents)}
                  </span>
                  <IconButton
                    aria-label="Excluir movimentação"
                    disabled={removeMovement.isPending}
                    onClick={() => {
                      setError(null);
                      removeMovement.mutate(
                        { reserveId: history.id, id: item.id },
                        { onError: (err) => setError(err.message) },
                      );
                    }}
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </li>
              ))}
            </ul>
            {history.initialCents > 0 && (
              <p className="text-xs text-gray-500">Valor inicial: {formatBRL(history.initialCents)}</p>
            )}
            {history.movements.length === 0 && (
              <p className="text-sm text-gray-500">Nenhuma movimentação ainda.</p>
            )}
            <FormError message={error} />
          </div>
        )}
      </Modal>

      <ConfirmDelete
        open={deleting !== null}
        title="Excluir caixinha"
        message={`Excluir "${deleting?.name}" apaga os depósitos e resgates dela do Fluxo Mensal, e o saldo volta a ser o de antes deles.`}
        pending={remove.isPending}
        onConfirm={(onError) =>
          deleting &&
          remove.mutate(deleting.id, {
            onSuccess: () => setDeleting(null),
            onError: (err) => onError(err.message),
          })
        }
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
