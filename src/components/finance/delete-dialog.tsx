'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import { monthLong } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import type { EntryDTO } from '@/types/finance';

type Scope = 'one' | 'following' | 'all';

export function DeleteDialog({ entry, onClose }: { entry: EntryDTO | null; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);

  const removeEntry = useFinanceMutation(
    (scope: Scope) => api(`/api/entries/${entry?.id}?scope=${scope}`, { method: 'DELETE' }),
    (scope) =>
      scope === 'one'
        ? 'Lançamento excluído'
        : scope === 'following'
          ? 'Parcelas excluídas'
          : 'Todas as parcelas excluídas',
  );
  const endRecurrence = useFinanceMutation(
    () => api(`/api/recurring/${entry?.recurringId}?from=${entry?.monthKey}`, { method: 'DELETE' }),
    'Recorrência encerrada',
  );

  const run = (action: () => void) => {
    setError(null);
    action();
  };
  const options = { onSuccess: onClose, onError: (err: Error) => setError(err.message) };

  const isInstallment = Boolean(entry?.installmentGroupId);
  const isRecurring = Boolean(entry?.recurringId);

  return (
    <Modal
      open={entry !== null}
      onClose={onClose}
      title={isRecurring ? 'Encerrar recorrência' : 'Excluir lançamento'}
    >
      {entry && (
        <div className="space-y-4">
          <p className="text-sm text-gray-300">
            <span className="font-medium text-white">{entry.description}</span> ·{' '}
            {formatBRL(entry.amountCents)}
          </p>

          {isRecurring && (
            <>
              <p className="text-sm text-gray-400">
                Esta conta se repete todo mês. A recorrência será encerrada a partir de{' '}
                {monthLong(entry.monthKey)}; os meses anteriores e lançamentos já pagos são mantidos.
              </p>
              <FormError message={error} />
              <div className="flex justify-end gap-2">
                <Button onClick={onClose}>Cancelar</Button>
                <Button
                  variant="danger"
                  disabled={endRecurrence.isPending}
                  onClick={() => run(() => endRecurrence.mutate(undefined, options))}
                >
                  Encerrar recorrência
                </Button>
              </div>
            </>
          )}

          {!isRecurring && isInstallment && (
            <>
              <p className="text-sm text-gray-400">
                Parcela {entry.installmentNumber}/{entry.installmentTotal}. O que deseja excluir?
              </p>
              <FormError message={error} />
              <div className="flex flex-col gap-2">
                <Button onClick={() => run(() => removeEntry.mutate('one', options))}>
                  Somente esta parcela
                </Button>
                <Button onClick={() => run(() => removeEntry.mutate('following', options))}>
                  Esta e as seguintes
                </Button>
                <Button variant="danger" onClick={() => run(() => removeEntry.mutate('all', options))}>
                  Todas as parcelas
                </Button>
                <Button variant="ghost" onClick={onClose}>
                  Cancelar
                </Button>
              </div>
            </>
          )}

          {!isRecurring && !isInstallment && (
            <>
              <p className="text-sm text-gray-400">Esta ação não pode ser desfeita.</p>
              <FormError message={error} />
              <div className="flex justify-end gap-2">
                <Button onClick={onClose}>Cancelar</Button>
                <Button
                  variant="danger"
                  disabled={removeEntry.isPending}
                  onClick={() => run(() => removeEntry.mutate('one', options))}
                >
                  Excluir
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
