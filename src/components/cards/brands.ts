import type { CardBrand } from '@/types/cards';

export const BRANDS: { value: CardBrand; label: string }[] = [
  { value: 'VISA', label: 'Visa' },
  { value: 'MASTERCARD', label: 'Mastercard' },
  { value: 'ELO', label: 'Elo' },
  { value: 'AMEX', label: 'American Express' },
  { value: 'HIPERCARD', label: 'Hipercard' },
  { value: 'OTHER', label: 'Outra' },
];

export const brandLabel = (brand: CardBrand) => BRANDS.find((item) => item.value === brand)?.label ?? 'Outra';

export const CARD_COLORS = [
  '#8B5CF6',
  '#3B82F6',
  '#F97316',
  '#10B981',
  '#EC4899',
  '#64748B',
  '#EF4444',
  '#06B6D4',
];
