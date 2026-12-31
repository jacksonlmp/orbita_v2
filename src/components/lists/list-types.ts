import { GraduationCap, ListChecks, ShoppingCart, Target, type LucideIcon } from 'lucide-react';
import type { ListDTO, ListType } from '@/types/lists';

interface ListTypeMeta {
  label: string;
  icon: LucideIcon;
  placeholder: string;
  subPlaceholder: string;
  doneLabel: string;
  hasTarget: boolean;
  hasDueDate: boolean;
}

export const LIST_TYPE_META: Record<ListType, ListTypeMeta> = {
  GOALS: {
    label: 'Metas',
    icon: Target,
    placeholder: 'Nova meta',
    subPlaceholder: 'Novo passo da meta',
    doneLabel: 'alcançadas',
    hasTarget: true,
    hasDueDate: true,
  },
  SHOPPING: {
    label: 'Compras',
    icon: ShoppingCart,
    placeholder: 'O que precisa comprar?',
    subPlaceholder: 'Novo item deste grupo',
    doneLabel: 'no carrinho',
    hasTarget: false,
    hasDueDate: false,
  },
  STUDY: {
    label: 'Estudo e Curso',
    icon: GraduationCap,
    placeholder: 'Novo módulo ou tema',
    subPlaceholder: 'Nova aula ou tópico',
    doneLabel: 'estudados',
    hasTarget: true,
    hasDueDate: true,
  },
  SIMPLE: {
    label: 'Simples',
    icon: ListChecks,
    placeholder: 'Novo item',
    subPlaceholder: 'Novo subitem',
    doneLabel: 'concluídos',
    hasTarget: false,
    hasDueDate: false,
  },
};

const COMPLETE_COLOR = '#22C55E';

export const listColor = (list: Pick<ListDTO, 'color' | 'progress'>) =>
  list.progress.percent === 100 ? COMPLETE_COLOR : list.color;
