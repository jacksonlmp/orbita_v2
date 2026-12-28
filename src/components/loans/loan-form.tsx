'use client';

import { MoneyInput } from '@/components/ui/money-input';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import { centsToInput, parseMoneyToCents } from '@/lib/money';
import type { LoanDTO, LoanKind } from '@/types/loans';

const parseRate = (value: string) => {
  const normalized = value.replace(',', '.').trim();
  if (normalized === '') return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const NOUN = { LOAN: 'empréstimo', FINANCING: 'financiamento' } as const;

export function LoanForm({
  open,
  onClose,
  loan,
  kind,
  onSaved,
}: {
  kind: LoanKind;
  open: boolean;
  onClose: () => void;
  loan: LoanDTO | null;
  onSaved?: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [principal, setPrincipal] = useState('');
  const [installment, setInstallment] = useState('');
  const [count, setCount] = useState('12');
  const [paidCount, setPaidCount] = useState('0');
  const [firstDueDate, setFirstDueDate] = useState(todayISO());
  const [rate, setRate] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setName(loan?.name ?? '');
    setPrincipal(loan ? centsToInput(loan.principalCents) : '');
    setInstallment(loan ? centsToInput(loan.installmentCents) : '');
    setCount(String(loan?.installments ?? 12));
    setPaidCount('0');
    setFirstDueDate(loan ? (loan.nextDueDate ?? '') : todayISO());
    setRate(loan?.interestRate != null ? String(loan.interestRate).replace('.', ',') : '');
  }, [open, loan]);

  const noun = NOUN[kind];
  const cap = noun[0].toUpperCase() + noun.slice(1);

  const save = useFinanceMutation(
    (payload: Record<string, unknown>) =>
      loan
        ? api<LoanDTO>(`/api/loans/${loan.id}`, { method: 'PATCH', body: payload })
        : api<LoanDTO>('/api/loans', { method: 'POST', body: payload }),
    () => (loan ? `${cap} atualizado com sucesso` : `${cap} cadastrado com sucesso`),
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const principalCents = parseMoneyToCents(principal);
    const installmentCents = parseMoneyToCents(installment);
    const ratePct = parseRate(rate);
    const parts = Number(count);
    const paid = Number(paidCount || 0);
    if (!principalCents || principalCents <= 0) return setError('Informe o valor total do empréstimo');
    if (!installmentCents || installmentCents <= 0) return setError('Informe o valor da parcela');
    if (Number.isNaN(ratePct)) return setError('Informe uma taxa de juros válida');
    if (!loan) {
      if (!Number.isInteger(parts) || parts < 1) return setError('Informe a quantidade de parcelas');
      if (!Number.isInteger(paid) || paid < 0 || paid > parts)
        return setError('As parcelas já pagas não podem passar do total de parcelas');
    }
    const payload: Record<string, unknown> = {
      name,
      principalCents,
      interestRate: ratePct,
      installmentCents,
    };
    if (loan?.nextDueDate) payload.nextDueDate = firstDueDate;
    if (!loan) {
      payload.kind = kind;
      payload.installments = parts;
      payload.paidInstallments = paid;
      payload.firstDueDate = firstDueDate;
    }
    save.mutate(payload, {
      onSuccess: (saved) => {
        onSaved?.(saved.id);
        onClose();
      },
      onError: (err) => setError(err.message),
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={loan ? `Editar ${noun}` : `Novo ${noun}`} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label={`Nome do ${noun}`}>
          <input
            className="field"
            placeholder={kind === 'FINANCING' ? 'Ex.: Financiamento Honda Civic' : 'Ex.: Empréstimo Nubank'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <Field label={kind === 'FINANCING' ? 'Valor financiado (R$)' : 'Valor total (R$)'}>
            <MoneyInput
              className="field"
              placeholder="0,00"
              value={principal}
              onChange={setPrincipal}
              required
            />
          </Field>
          <Field label="Valor da parcela (R$)">
            <MoneyInput
              className="field"
              placeholder="0,00"
              value={installment}
              onChange={setInstallment}
              required
            />
          </Field>
        </div>
        {!loan && (
          <>
            <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
              <Field label="Quantidade de parcelas">
                <input
                  type="number"
                  min={1}
                  max={480}
                  className="field"
                  value={count}
                  onChange={(e) => setCount(e.target.value)}
                  required
                />
              </Field>
              <Field label="Parcelas já pagas">
                <input
                  type="number"
                  min={0}
                  max={Number(count) || 0}
                  className="field"
                  value={paidCount}
                  onChange={(e) => setPaidCount(e.target.value)}
                />
              </Field>
            </div>
            <Field
              label="Vencimento da próxima parcela"
              hint="Data da próxima parcela a pagar (a 1ª, se nenhuma foi paga). As demais vencem no mesmo dia dos outros meses e as já pagas ficam marcadas como pagas."
            >
              <input
                type="date"
                className="field"
                value={firstDueDate}
                onChange={(e) => setFirstDueDate(e.target.value)}
                required
              />
            </Field>
          </>
        )}
        {loan?.nextDueDate && (
          <Field
            label="Vencimento do boleto (próxima parcela)"
            hint="As parcelas em aberto passam a vencer nesse dia, a partir dessa data."
          >
            <input
              type="date"
              className="field"
              value={firstDueDate}
              onChange={(e) => setFirstDueDate(e.target.value)}
              required
            />
          </Field>
        )}
        <Field label="Juros ao mês (%) — opcional" hint="Apenas informativo, não altera as parcelas.">
          <input
            className="field"
            inputMode="decimal"
            placeholder="Ex.: 2,5"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </Field>
        {loan && (
          <p className="text-xs text-gray-500">
            Alterações no valor e no vencimento valem só para as parcelas ainda não pagas. A quantidade de
            parcelas não pode ser alterada.
          </p>
        )}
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
