'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CategoryManager } from '@/components/finance/category-manager';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { MoneyInput } from '@/components/ui/money-input';
import { useCards } from '@/hooks/cards';
import { useCategories, useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { ReserveDTO } from '@/types/finance';

const PALETTE = ['#22C55E', '#3B82F6', '#8B5CF6', '#06B6D4', '#F59E0B', '#EF4444', '#EC4899', '#64748B'];

const EMPTY = { name: '', bank: '', color: PALETTE[0], categoryId: '', initial: '' };

export function ReserveForm({
  open,
  reserve,
  onClose,
}: {
  open: boolean;
  reserve: ReserveDTO | null;
  onClose: () => void;
}) {
  const { data: categories } = useCategories();
  const { data: cards } = useCards();
  const [form, setForm] = useState(EMPTY);
  const [managing, setManaging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      reserve
        ? {
            name: reserve.name,
            bank: reserve.bank,
            color: reserve.color,
            categoryId: reserve.category?.id ?? '',
            initial: centsToInput(reserve.initialCents),
          }
        : EMPTY,
    );
  }, [open, reserve]);

  const save = useFinanceMutation(
    (body: object) =>
      api(reserve ? `/api/reserves/${reserve.id}` : '/api/reserves', {
        method: reserve ? 'PATCH' : 'POST',
        body,
      }),
    reserve ? 'Caixinha atualizada' : 'Caixinha criada',
  );

  const banks = [
    ...new Set([...(cards?.map((card) => card.name) ?? []), ...(reserve ? [reserve.bank] : [])]),
  ];

  const set = (field: keyof typeof EMPTY) => (value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const initialCents = parseMoneyToCents(form.initial || '0');
    if (initialCents === null || initialCents < 0) return setError('Informe um valor válido');
    const { name, bank, color, categoryId } = form;
    save.mutate(
      { name, bank, color, categoryId, initialCents },
      { onSuccess: onClose, onError: (err) => setError(err.message) },
    );
  };

  return (
    <>
      <Modal open={open && !managing} onClose={onClose} title={reserve ? 'Editar caixinha' : 'Nova caixinha'}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Nome">
            <input
              className="field"
              value={form.name}
              onChange={(event) => set('name')(event.target.value)}
              maxLength={60}
              autoFocus
              required
            />
          </Field>
          <Field label="Banco onde o dinheiro está">
            <select
              className="field"
              value={form.bank}
              onChange={(event) => set('bank')(event.target.value)}
              required
            >
              <option value="">Selecione</option>
              {banks.map((bank) => (
                <option key={bank} value={bank}>
                  {bank}
                </option>
              ))}
            </select>
          </Field>
          {cards?.length === 0 && (
            <p className="text-xs text-gray-400">
              Nenhum cartão cadastrado.{' '}
              <Link href="/financeiro/cartoes" className="text-accent">
                Cadastrar em Cartões
              </Link>
            </p>
          )}
          <Field label="Categoria">
            <select
              className="field"
              value={form.categoryId}
              onChange={(event) => set('categoryId')(event.target.value)}
              required
            >
              <option value="">Selecione</option>
              {categories
                ?.filter((category) => !category.system)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </Field>
          <button type="button" onClick={() => setManaging(true)} className="text-xs text-accent">
            Criar ou excluir categorias
          </button>
          <Field label="Valor que já está guardado (R$)" hint="Não é descontado do saldo.">
            <MoneyInput className="field" value={form.initial} onChange={set('initial')} />
          </Field>
          <div className="flex gap-2">
            {PALETTE.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={`Cor ${option}`}
                onClick={() => set('color')(option)}
                className="h-6 w-6 rounded-full border-2 transition"
                style={{
                  backgroundColor: option,
                  borderColor: form.color === option ? '#fff' : 'transparent',
                }}
              />
            ))}
          </div>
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
      <CategoryManager open={open && managing} onClose={() => setManaging(false)} />
    </>
  );
}
