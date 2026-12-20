'use client';

import { CreditCard, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CardForm } from '@/components/cards/card-form';
import { CardTile } from '@/components/cards/card-tile';
import { InvoicePanel } from '@/components/cards/invoice-panel';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { PageHeader } from '@/components/ui/page-header';
import { useCards } from '@/hooks/cards';
import { useFinanceMutation } from '@/hooks/finance';
import { api } from '@/lib/api';
import type { CardDTO } from '@/types/cards';

export default function CartoesPage() {
  const { data: cards, isLoading } = useCards();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CardDTO | null>(null);
  const [deleting, setDeleting] = useState<CardDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = useFinanceMutation(
    (id: string) => api(`/api/cards/${id}`, { method: 'DELETE' }),
    'Cartão excluído',
  );

  useEffect(() => {
    if (!cards) return;
    if (!selectedId || !cards.some((card) => card.id === selectedId)) setSelectedId(cards[0]?.id ?? null);
  }, [cards, selectedId]);

  const selected = cards?.find((card) => card.id === selectedId) ?? null;

  const openForm = (card: CardDTO | null) => {
    setEditing(card);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Financeiro" subtitle="Cartões" />

      <div className="flex justify-end">
        <Button variant="primary" onClick={() => openForm(null)}>
          <Plus size={17} /> Novo cartão
        </Button>
      </div>

      {!isLoading && cards?.length === 0 && (
        <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-accent">
            <CreditCard size={26} />
          </div>
          <p className="text-lg font-semibold text-white">Nenhum cartão cadastrado</p>
          <p className="max-w-sm text-gray-400">
            Cadastre um cartão e lance as compras: o valor da fatura aparece automaticamente no Fluxo Mensal.
          </p>
        </GlassCard>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards?.map((card) => (
          <CardTile
            key={card.id}
            card={card}
            selected={card.id === selectedId}
            onSelect={() => setSelectedId(card.id)}
            onEdit={() => openForm(card)}
            onDelete={() => {
              setError(null);
              setDeleting(card);
            }}
          />
        ))}
      </div>

      {selected && <InvoicePanel key={selected.id} card={selected} />}

      <CardForm open={formOpen} onClose={() => setFormOpen(false)} card={editing} onSaved={setSelectedId} />

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Excluir cartão">
        {deleting && (
          <div className="space-y-4">
            <p className="text-gray-300">
              Excluir <span className="font-medium text-white">{deleting.name}</span> remove todas as compras
              e faturas desse cartão, inclusive do Fluxo Mensal. Esta ação não pode ser desfeita.
            </p>
            <FormError message={error} />
            <div className="flex justify-end gap-2">
              <Button onClick={() => setDeleting(null)}>Cancelar</Button>
              <Button
                variant="danger"
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(deleting.id, {
                    onSuccess: () => setDeleting(null),
                    onError: (e) => setError(e.message),
                  })
                }
              >
                Excluir cartão
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
