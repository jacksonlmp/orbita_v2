'use client';

import { CreditCard, Plus, Repeat, Tags, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { CategoryManager } from '@/components/finance/category-manager';
import { EntryForm } from '@/components/finance/entry-form';
import { EntryTable } from '@/components/finance/entry-table';
import { InstallmentForm } from '@/components/finance/installment-form';
import { MonthFlow } from '@/components/finance/month-flow';
import { RecurringManager } from '@/components/finance/recurring-manager';
import { SummaryCards } from '@/components/finance/summary-cards';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { currentMonthKey } from '@/lib/dates';
import type { EntryDTO, EntryType } from '@/types/finance';

type Dialog = 'entry' | 'installment' | 'recurring' | 'categories' | null;

export default function FinanceiroPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [dialog, setDialog] = useState<Dialog>(null);
  const [editing, setEditing] = useState<EntryDTO | null>(null);
  const [newType, setNewType] = useState<EntryType>('EXPENSE');

  const close = () => {
    setDialog(null);
    setEditing(null);
  };

  const openNew = (type: EntryType) => {
    setEditing(null);
    setNewType(type);
    setDialog('entry');
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Financeiro" subtitle="Fluxo Mensal" />
      <MonthFlow month={month} onSelect={setMonth} />

      <div className="flex flex-wrap justify-end gap-2">
        <Button onClick={() => setDialog('categories')}>
          <Tags size={16} /> Categorias
        </Button>
        <Button onClick={() => setDialog('recurring')}>
          <Repeat size={16} /> Recorrentes
        </Button>
        <Button onClick={() => setDialog('installment')}>
          <CreditCard size={16} /> Parcelamento
        </Button>
        <Button onClick={() => openNew('INCOME')}>
          <TrendingUp size={16} /> Nova receita
        </Button>
        <Button variant="primary" onClick={() => openNew('EXPENSE')}>
          <Plus size={17} /> Nova conta
        </Button>
      </div>

      <SummaryCards month={month} />

      <EntryTable
        month={month}
        onEdit={(entry) => {
          setEditing(entry);
          setDialog('entry');
        }}
      />

      <EntryForm
        open={dialog === 'entry'}
        onClose={close}
        month={month}
        entry={editing}
        defaultType={newType}
      />
      <InstallmentForm open={dialog === 'installment'} onClose={close} month={month} />
      <RecurringManager open={dialog === 'recurring'} onClose={close} />
      <CategoryManager open={dialog === 'categories'} onClose={close} />
    </div>
  );
}
