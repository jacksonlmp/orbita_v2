'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useCarMutation } from '@/hooks/car';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { MaintenanceDTO } from '@/types/car';

export function MaintenanceForm({
  open,
  onClose,
  item,
}: {
  open: boolean;
  onClose: () => void;
  item: MaintenanceDTO | null;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [km, setKm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTitle(item?.title ?? '');
    setDescription(item?.description ?? '');
    setAmount(item ? centsToInput(item.amountCents) : '');
    setDate(item?.date ?? todayISO());
    setKm(item?.km != null ? String(item.km) : '');
  }, [open, item]);

  const save = useCarMutation(
    (payload: Omit<MaintenanceDTO, 'id'>) =>
      item
        ? api<MaintenanceDTO>(`/api/car/maintenance/${item.id}`, { method: 'PATCH', body: payload })
        : api<MaintenanceDTO>('/api/car/maintenance', { method: 'POST', body: payload }),
    () => (item ? 'Manutenção atualizada com sucesso' : 'Manutenção registrada com sucesso'),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const cents = parseMoneyToCents(amount);
    if (cents === null || cents < 0) return setError('Informe o valor da manutenção');
    save.mutate(
      {
        title,
        description: description.trim() === '' ? null : description.trim(),
        amountCents: cents,
        date,
        km: km.trim() === '' ? null : Number(km.replace(/\D/g, '')),
      },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={item ? 'Editar manutenção' : 'Nova manutenção'} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Título">
          <input
            className="field"
            placeholder="Ex.: Troca de óleo e filtros"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
          <Field label="Valor (R$)">
            <input
              className="field"
              inputMode="decimal"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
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
          <Field label="Km (opcional)">
            <input
              className="field"
              inputMode="numeric"
              placeholder="Ex.: 45000"
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Descrição" hint="Itens que foram feitos na manutenção.">
          <textarea
            className="field h-28 resize-none py-2.5"
            placeholder="Ex.: Óleo 5W30, filtro de óleo, filtro de ar, alinhamento"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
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
