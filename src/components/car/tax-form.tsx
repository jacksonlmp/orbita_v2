'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { monthlyDates, splitCents } from '@/domain/car/taxes';
import { useCarMutation } from '@/hooks/car';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { formatBRL, parseMoneyToCents } from '@/lib/money';
import type { VehicleTaxKind } from '@/types/car-taxes';

type Charge = { kind: VehicleTaxKind; totalCents: number; dates: string[] };

export function TaxForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [year, setYear] = useState('');
  const [ipva, setIpva] = useState('');
  const [count, setCount] = useState(1);
  const [dates, setDates] = useState<string[]>([]);
  const [licensing, setLicensing] = useState('');
  const [licensingDate, setLicensingDate] = useState('');
  const [fire, setFire] = useState('');
  const [fireDate, setFireDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const today = todayISO();
    setYear(today.slice(0, 4));
    setIpva('');
    setCount(1);
    setDates([today]);
    setLicensing('');
    setLicensingDate(today);
    setFire('');
    setFireDate(today);
    setError(null);
  }, [open]);

  const create = useCarMutation(
    (payload: { year: number; charges: Charge[] }) =>
      api('/api/car/taxes', { method: 'POST', body: payload }),
    'Lançado no fluxo mensal',
  );

  const changeCount = (next: number) => {
    setCount(next);
    if (dates[0]) setDates(monthlyDates(dates[0], next));
  };

  const changeDate = (index: number, value: string) => {
    if (index === 0 && value) setYear(value.slice(0, 4));
    setDates((current) =>
      index === 0 && value
        ? monthlyDates(value, count)
        : current.map((date, position) => (position === index ? value : date)),
    );
  };

  const ipvaCents = parseMoneyToCents(ipva) ?? 0;
  const preview = ipvaCents > 0 ? splitCents(ipvaCents, count) : [];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const inputs = [
      { kind: 'IPVA' as const, value: ipva, dates },
      { kind: 'LICENSING' as const, value: licensing, dates: [licensingDate] },
      { kind: 'FIRE' as const, value: fire, dates: [fireDate] },
    ].filter((input) => input.value.trim());
    const charges = inputs.map((input) => ({
      kind: input.kind,
      totalCents: parseMoneyToCents(input.value) ?? 0,
      dates: input.dates,
    }));
    if (charges.length === 0) return setError('Informe ao menos um valor');
    if (charges.some((charge) => charge.totalCents <= 0)) return setError('Informe valores válidos');
    create.mutate(
      { year: Number(year), charges },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  const money = (label: string, value: string, onChange: (next: string) => void) => (
    <Field label={label}>
      <input
        className="field"
        inputMode="decimal"
        placeholder="0,00"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );

  return (
    <Modal open={open} onClose={onClose} title="Novo IPVA / Licenciamento">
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
          {money('IPVA - valor integral (R$)', ipva, setIpva)}
          <Field label="Parcelas">
            <select className="field" value={count} onChange={(e) => changeCount(Number(e.target.value))}>
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index + 1} value={index + 1}>
                  {index === 0 ? 'Cota única' : `${index + 1}x`}
                </option>
              ))}
            </select>
          </Field>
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
                onChange={(e) => changeDate(index, e.target.value)}
                required
              />
            </Field>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {money('Licenciamento (R$)', licensing, setLicensing)}
          <Field label="Vencimento">
            <input
              type="date"
              className="field"
              value={licensingDate}
              onChange={(e) => setLicensingDate(e.target.value)}
              required={Boolean(licensing)}
            />
          </Field>
          {money('Taxa de bombeiros (R$)', fire, setFire)}
          <Field label="Vencimento">
            <input
              type="date"
              className="field"
              value={fireDate}
              onChange={(e) => setFireDate(e.target.value)}
              required={Boolean(fire)}
            />
          </Field>
        </div>
        <p className="text-xs text-gray-500">
          Deixe em branco o que não se aplica. A taxa de bombeiros para veículos só é cobrada em alguns
          estados, como Pernambuco.
        </p>
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={create.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
