export const WIDGET_SIZES = [3, 4, 6, 8, 12] as const;

export type WidgetSize = (typeof WIDGET_SIZES)[number];

export const SIZE_LABELS: Record<WidgetSize, string> = {
  3: '1/4 da largura',
  4: '1/3 da largura',
  6: 'Metade',
  8: '2/3 da largura',
  12: 'Largura total',
};

export const WIDGETS = [
  { id: 'banner', name: 'Banner de boas-vindas', size: 12 },
  { id: 'balance', name: 'Saldo consolidado', size: 3 },
  { id: 'income', name: 'Receitas do mês', size: 3 },
  { id: 'expense', name: 'Gastos do mês', size: 3 },
  { id: 'due', name: 'A vencer no mês', size: 3 },
  { id: 'activity', name: 'Gráfico do ano', size: 8 },
  { id: 'upcoming', name: 'Próximos vencimentos', size: 4 },
  { id: 'vale', name: 'Vale alimentação', size: 6 },
  { id: 'cards', name: 'Cartões', size: 6 },
  { id: 'loans', name: 'Empréstimos', size: 6 },
  { id: 'car', name: 'Carro', size: 12, module: 'carro' },
  { id: 'fuel', name: 'Gasolina', size: 6, module: 'carro.gasolina' },
  { id: 'maintenance', name: 'Manutenção', size: 6, module: 'carro.manutencao' },
  { id: 'insurance', name: 'Seguro', size: 6, module: 'carro.seguro' },
  { id: 'projects', name: 'Projetos', size: 6, module: 'projetos' },
  { id: 'todos', name: 'TO DO', size: 6, module: 'todos' },
  { id: 'habits', name: 'Hábitos de hoje', size: 6, module: 'habitos' },
  { id: 'lists', name: 'Listas', size: 6, module: 'listas' },
  { id: 'recent', name: 'Lançamentos do mês', size: 8 },
  { id: 'calendar', name: 'Calendário', size: 4 },
] as const satisfies readonly { id: string; name: string; size: WidgetSize; module?: string }[];

export type WidgetId = (typeof WIDGETS)[number]['id'];

export const WIDGET_IDS = WIDGETS.map((widget) => widget.id) as [WidgetId, ...WidgetId[]];

export const BANNER_THEMES = {
  violet: { label: 'Violeta', tint: 'bg-indigo-500/10' },
  ocean: { label: 'Oceano', tint: 'bg-sky-500/10' },
  forest: { label: 'Floresta', tint: 'bg-emerald-500/10' },
  sunset: { label: 'Pôr do sol', tint: 'bg-amber-500/10' },
  none: { label: 'Sem cor', tint: 'bg-transparent' },
} as const;

export type BannerTheme = keyof typeof BANNER_THEMES;

export interface Banner {
  title: string;
  showGreeting: boolean;
  showSummary: boolean;
  showArt: boolean;
  theme: BannerTheme;
  image: string | null;
}

export interface WidgetConfig {
  id: WidgetId;
  visible: boolean;
  size: WidgetSize;
}

export interface DashboardLayout {
  banner: Banner;
  widgets: WidgetConfig[];
}

export const DEFAULT_LAYOUT: DashboardLayout = {
  banner: {
    title: 'Tudo no seu orbitar, em um só lugar.',
    showGreeting: true,
    showSummary: true,
    showArt: true,
    theme: 'violet',
    image: null,
  },
  widgets: WIDGETS.map(({ id, size }) => ({ id, size, visible: true })),
};

export function mergeLayout(saved: Partial<DashboardLayout> | null): DashboardLayout {
  if (!saved) return DEFAULT_LAYOUT;
  const known = new Set<string>(WIDGET_IDS);
  const kept = (saved.widgets ?? []).filter(
    (widget, index, list) =>
      known.has(widget.id) && list.findIndex((other) => other.id === widget.id) === index,
  );
  const present = new Set(kept.map((widget) => widget.id));
  return {
    banner: { ...DEFAULT_LAYOUT.banner, ...saved.banner },
    widgets: [...kept, ...DEFAULT_LAYOUT.widgets.filter((widget) => !present.has(widget.id))],
  };
}
