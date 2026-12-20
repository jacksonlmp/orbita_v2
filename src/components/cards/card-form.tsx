'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { CardBrand, CardDTO } from '@/types/cards';
import { BRANDS, CARD_COLORS } from './brands';

export function CardForm({
  open,
  onClose,
  card,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  card: CardDTO | null;
  onSaved?: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState<CardBrand>('MASTERCARD');
  const [last4, setLast4] = useState('');
  const [limit, setLimit] = useState('');
  const [closingDay, setClosingDay] = useState('10');
  const [dueDay, setDueDay] = useState('17');
  const [color, setColor] = useState(CARD_COLORS[0]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(card?.name ?? '');
    setBrand(card?.brand ?? 'MASTERCARD');
    setLast4(card?.last4 ?? '');
    setLimit(card ? centsToInput(card.limitCents) : '');
    setClosingDay(String(card?.closingDay ?? 10));
    setDueDay(String(card?.dueDay ?? 17));
    setColor(card?.color ?? CARD_COLORS[0]);
  }, [open, card]);

  const save = useFinanceMutation(
    (payload: Record<string, unknown>) =>
      card
        ? api<CardDTO>(`/api/cards/${card.id}`, { method: 'PATCH', body: payload })
        : api<CardDTO>('/api/cards', { method: 'POST', body: payload }),
    () => (card ? 'Cartão atualizado com sucesso' : 'Cartão cadastrado com sucesso'),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const limitCents = parseMoneyToCents(limit);
    if (!limitCents || limitCents <= 0) return setError('Informe um limite válido');
    save.mutate(
      {
        name,
        brand,
        last4: last4 || null,
        limitCents,
        closingDay: Number(closingDay),
        dueDay: Number(dueDay),
        color,
      },
      {
        onSuccess: (saved) => {
          onSaved?.(saved.id);
          onClose();
        },
        onError: (err) => setError(err.message),
      },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={card ? 'Editar cartão' : 'Novo cartão'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome do cartão">
          <input
            className="field"
            placeholder="Ex.: Nubank"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Bandeira">
            <select className="field" value={brand} onChange={(e) => setBrand(e.target.value as CardBrand)}>
              {BRANDS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Final do cartão (opcional)">
            <input
              className="field"
              inputMode="numeric"
              maxLength={4}
              placeholder="1234"
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
            />
          </Field>
        </div>
        <Field label="Limite total (R$)">
          <input
            className="field"
            inputMode="decimal"
            placeholder="0,00"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dia do fechamento" hint="Compras após esse dia vão para a próxima fatura">
            <input
              type="number"
              min={1}
              max={31}
              className="field"
              value={closingDay}
              onChange={(e) => setClosingDay(e.target.value)}
              required
            />
          </Field>
          <Field label="Dia do vencimento">
            <input
              type="number"
              min={1}
              max={31}
              className="field"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              required
            />
          </Field>
        </div>
        <div>
          <span className="label">Cor</span>
          <div className="flex gap-2">
            {CARD_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={`Cor ${option}`}
                onClick={() => setColor(option)}
                className="h-7 w-7 rounded-full border-2 transition"
                style={{ backgroundColor: option, borderColor: color === option ? '#fff' : 'transparent' }}
              />
            ))}
          </div>
        </div>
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
