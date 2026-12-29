'use client';

import { MoneyInput } from '@/components/ui/money-input';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCarMutation } from '@/hooks/car';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { FuelEntryDTO } from '@/types/car';

const parseDecimal = (value: string) => {
  const normalized = value.replace(',', '.').trim();
  if (normalized === '') return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
};

export function FuelForm({
  open,
  onClose,
  item,
}: {
  open: boolean;
  onClose: () => void;
  item: FuelEntryDTO | null;
}) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [liters, setLiters] = useState('');
  const [km, setKm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setAmount(item ? centsToInput(item.amountCents) : '');
    setDate(item?.date ?? todayISO());
    setLiters(item?.liters != null ? String(item.liters).replace('.', ',') : '');
    setKm(item?.km != null ? String(item.km) : '');
  }, [open, item]);

  const save = useCarMutation(
    (payload: Omit<FuelEntryDTO, 'id' | 'monthKey'>) =>
      item
        ? api<FuelEntryDTO>(`/api/car/fuel/${item.id}`, { method: 'PATCH', body: payload })
        : api<FuelEntryDTO>('/api/car/fuel', { method: 'POST', body: payload }),
    () => (item ? 'Abastecimento atualizado com sucesso' : 'Abastecimento registrado com sucesso'),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const cents = parseMoneyToCents(amount);
    const litersValue = parseDecimal(liters);
    if (!cents || cents <= 0) return setError('Informe o valor gasto');
    if (Number.isNaN(litersValue)) return setError('Litros inválidos');
    save.mutate(
      {
        amountCents: cents,
        date,
        liters: litersValue,
        km: km.trim() === '' ? null : Number(km.replace(/\D/g, '')),
      },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={item ? 'Editar abastecimento' : 'Novo abastecimento'}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <Field label="Valor gasto (R$)">
            <MoneyInput
              className="field"
              placeholder="0,00"
              value={amount}
              onChange={setAmount}
              required
              autoFocus
            />
          </Field>
          <Field label="Data">
            <input
              type="date"
              className="field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </Field>
        </div>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <Field label="Litros (opcional)">
            <input
              className="field"
              inputMode="decimal"
              placeholder="Ex.: 38,5"
              value={liters}
              onChange={(e) => setLiters(e.target.value)}
            />
          </Field>
          <Field label="Km atual (opcional)">
            <input
              className="field"
              inputMode="numeric"
              placeholder="Ex.: 45120"
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </Field>
        </div>
        <p className="text-xs text-gray-400">
          Com litros e km informados, o consumo médio (km/l) e o preço por litro são calculados na Visão
          Geral.
        </p>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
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
