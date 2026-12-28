const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlRounded = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

export const formatBRL = (cents: number): string => brl.format(cents / 100);

export const formatBRLRounded = (cents: number): string => brlRounded.format(cents / 100);

export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/R\$/g, '').replace(/\s/g, '');
  if (!cleaned) return null;
  const grouped = /^-?\d{1,3}(\.\d{3})+$/.test(cleaned);
  const normalized =
    cleaned.includes(',') || grouped ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

const inputFormat = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function centsToInput(cents: number): string {
  return inputFormat.format(cents / 100);
}

export function maskMoneyInput(text: string): string {
  const sign = text.trim().startsWith('-') ? '-' : '';
  const [integer, ...decimals] = text.replace(/[^\d,]/g, '').split(',');
  const digits = integer.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (decimals.length === 0) return `${sign}${digits}`;
  return `${sign}${digits || '0'},${decimals.join('').slice(0, 2)}`;
}

export function completeMoneyInput(text: string): string {
  const cents = parseMoneyToCents(text.replace(/,$/, ''));
  return cents === null ? text : centsToInput(cents);
}
