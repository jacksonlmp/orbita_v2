'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { monthlyDates, splitCents } from '@/domain/car/taxes';
import { useCarMutation } from '@/hooks/car';
import { api } from '@/lib/api';
import { centsToInput, formatBRL, parseMoneyToCents } from '@/lib/money';
import type { VehicleTaxDTO } from '@/types/car-taxes';

type Payload = { id: string; year: number; totalCents: number; dates: string[] };

export function TaxEditForm({
  tax,
  title,
  onClose,
}: {
  tax: VehicleTaxDTO | null;
  title: string;
  onClose: () => void;
}) {
  const [year, setYear] = useState('');
  const [amount, setAmount] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tax) return;
    setYear(String(tax.year));
    setAmount(centsToInput(tax.totalCents));
    setDates(tax.installments.map((entry) => entry.dueDate));
    setError(null);
  }, [tax]);

  const update = useCarMutation(
    ({ id, ...body }: Payload) => api(`/api/car/taxes/${id}`, { method: 'PATCH', body }),
    'Lançamento atualizado',
  );

  const changeCount = (count: number) =>
    setDates((current) =>
      count <= current.length
        ? current.slice(0, count)
        : [...current, ...monthlyDates(current[current.length - 1], count - current.length + 1).slice(1)],
    );

  const totalCents = parseMoneyToCents(amount) ?? 0;
  const preview = totalCents > 0 && dates.length ? splitCents(totalCents, dates.length) : [];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!tax) return;
    if (totalCents <= 0) return setError('Informe um valor válido');
    update.mutate(
      { id: tax.id, year: Number(year), totalCents, dates },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={tax !== null} onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Ano de referência">
          <input
            type="number"
            className="field"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor integral (R$)">
            <input
              className="field"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </Field>
          {tax?.kind === 'IPVA' && (
            <Field label="Parcelas">
              <select
                className="field"
                value={dates.length}
                onChange={(e) => changeCount(Number(e.target.value))}
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    {index === 0 ? 'Cota única' : `${index + 1}x`}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {dates.map((date, index) => (
            <Field
              key={index}
              label={`${index + 1}ª parcela${preview[index] ? ` · ${formatBRL(preview[index])}` : ''}`}
            >
              <input
                type="date"
                className="field"
                value={date}
                onChange={(e) =>
                  setDates((current) =>
                    current.map((item, position) => (position === index ? e.target.value : item)),
                  )
                }
                required
              />
            </Field>
          ))}
        </div>
        {tax && tax.paidCents > 0 && (
          <p className="text-xs text-gray-500">
            As parcelas pagas continuam pagas, mas passam a usar o novo valor e a nova data.
          </p>
        )}
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={update.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
