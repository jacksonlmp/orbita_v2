'use client';

import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Pencil,
  ReceiptText,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { useFinanceMutation, useSummary } from '@/hooks/finance';
import { api } from '@/lib/api';
import { monthLong } from '@/lib/dates';
import { centsToInput, formatBRL, parseMoneyToCents } from '@/lib/money';

function CardShell({
  label,
  value,
  icon,
  tint,
  footer,
  action,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tint: string;
  footer: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <GlassCard className="flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
        </div>
        <div className="flex items-center gap-1">
          {action}
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}>{icon}</div>
        </div>
      </div>
      <div className="border-t border-white/10 pt-3">{footer}</div>
    </GlassCard>
  );
}

function OpeningBalanceModal({
  open,
  onClose,
  current,
}: {
  open: boolean;
  onClose: () => void;
  current: number;
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = useFinanceMutation(
    (openingBalanceCents: number) => api('/api/settings', { method: 'PUT', body: { openingBalanceCents } }),
    'Saldo inicial atualizado',
  );

  useEffect(() => {
    if (open) {
      setValue(centsToInput(current));
      setError(null);
    }
  }, [open, current]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const cents = parseMoneyToCents(value);
    if (cents === null) return setError('Informe um valor válido');
    save.mutate(cents, { onSuccess: onClose, onError: (err) => setError(err.message) });
  };

  return (
    <Modal open={open} onClose={onClose} title="Saldo inicial">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-400">
          Quanto você tinha antes de começar a registrar os lançamentos no Orbita.
        </p>
        <Field label="Saldo inicial (R$)">
          <input
            className="field"
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
          />
        </Field>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function SummaryCards({ month }: { month: string }) {
  const { data } = useSummary(month);
  const [editing, setEditing] = useState(false);

  if (!data) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <GlassCard key={index} className="h-[150px] animate-pulse" />
        ))}
      </div>
    );
  }

  const change = data.balanceChangePct;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <CardShell
        label="Saldo total consolidado"
        value={formatBRL(data.balanceCents)}
        icon={<Wallet size={18} className="text-emerald-300" />}
        tint="bg-emerald-500/15"
        action={
          <IconButton
            aria-label="Editar saldo inicial"
            title="Editar saldo inicial"
            onClick={() => setEditing(true)}
          >
            <Pencil size={14} />
          </IconButton>
        }
        footer={
          change === null ? (
            <Badge>Sem comparação com o mês anterior</Badge>
          ) : (
            <Badge tone={change >= 0 ? 'ok' : 'danger'}>
              {change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              {change >= 0 ? '+' : ''}
              {change.toFixed(1).replace('.', ',')}% vs mês anterior
            </Badge>
          )
        }
      />
      <CardShell
        label={`Contas a vencer · ${monthLong(month)}`}
        value={formatBRL(data.pendingExpenseCents)}
        icon={<ReceiptText size={18} className="text-red-300" />}
        tint="bg-red-500/15"
        footer={
          data.pendingCount === 0 ? (
            <Badge tone="ok">
              <CheckCircle2 size={12} /> Tudo pago neste mês
            </Badge>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Badge tone="danger">
                <AlertTriangle size={12} /> {data.pendingCount}{' '}
                {data.pendingCount === 1 ? 'conta pendente' : 'contas pendentes'}
              </Badge>
              {data.overdueCount > 0 && <Badge tone="warn">{data.overdueCount} vencida(s)</Badge>}
            </div>
          )
        }
      />
      <CardShell
        label={`Resultado do mês`}
        value={formatBRL(data.resultCents)}
        icon={<TrendingUp size={18} className="text-blue-300" />}
        tint="bg-blue-500/15"
        footer={
          <p className="text-xs text-gray-400">
            Receitas <span className="font-medium text-green-300">{formatBRL(data.incomeCents)}</span> ·
            Gastos <span className="font-medium text-red-300">{formatBRL(data.expenseCents)}</span>
          </p>
        }
      />
      <OpeningBalanceModal
        open={editing}
        onClose={() => setEditing(false)}
        current={data.openingBalanceCents}
      />
    </div>
  );
}
