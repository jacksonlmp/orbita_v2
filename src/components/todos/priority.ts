export const PRIORITIES = [
  { value: 1, label: 'P1', name: 'Urgente', color: '#EF4444' },
  { value: 2, label: 'P2', name: 'Alta', color: '#F59E0B' },
  { value: 3, label: 'P3', name: 'Média', color: '#3B82F6' },
  { value: 4, label: 'P4', name: 'Baixa', color: '#9CA3AF' },
] as const;

export const priorityColor = (value: number) =>
  PRIORITIES.find((item) => item.value === value)?.color ?? PRIORITIES[3].color;
