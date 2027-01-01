export interface SubmoduleDefinition {
  key: string;
  name: string;
  icon: string;
  href: string;
  fixed?: boolean;
}

export interface ModuleDefinition {
  children?: SubmoduleDefinition[];
  key: string;
  name: string;
  description: string;
  icon: string;
  href: string;
  implemented: boolean;
  defaultEnabled: boolean;
}

export const MODULE_CATALOG: ModuleDefinition[] = [
  {
    key: 'financeiro',
    name: 'Financeiro',
    description: 'Contas mensais, parcelamentos, receitas e fluxo de caixa.',
    icon: 'wallet',
    href: '/financeiro',
    children: [
      { key: 'fluxo', name: 'Fluxo Mensal', icon: 'activity', href: '/financeiro', fixed: true },
      { key: 'cartoes', name: 'Cartões', icon: 'credit-card', href: '/financeiro/cartoes' },
      { key: 'vale', name: 'Vale', icon: 'ticket', href: '/financeiro/vale' },
      { key: 'emprestimo', name: 'Empréstimo', icon: 'landmark', href: '/financeiro/emprestimo' },
      { key: 'reservas', name: 'Reservas', icon: 'piggy-bank', href: '/financeiro/reservas' },
      { key: 'relatorios', name: 'Relatórios', icon: 'bar-chart', href: '/financeiro/relatorios' },
    ],
    implemented: true,
    defaultEnabled: true,
  },
  {
    key: 'projetos',
    name: 'Projetos',
    description: 'Acompanhe projetos, prazos e progresso.',
    icon: 'folder-kanban',
    href: '/projetos',
    children: [
      { key: 'geral', name: 'Visão Geral', icon: 'folder-kanban', href: '/projetos', fixed: true },
      { key: 'brainstorming', name: 'Notas e Grafo', icon: 'network', href: '/projetos/brainstorming' },
      { key: 'quadros', name: 'Quadros', icon: 'kanban', href: '/projetos/quadros' },
      { key: 'cronograma', name: 'Cronograma', icon: 'gantt-chart', href: '/projetos/cronograma' },
      { key: 'relatorios', name: 'Relatórios', icon: 'bar-chart', href: '/projetos/relatorios' },
    ],
    implemented: true,
    defaultEnabled: false,
  },
  {
    key: 'carro',
    name: 'Carro',
    description: 'Manutenções, abastecimentos e documentos do veículo.',
    icon: 'car',
    href: '/carro',
    children: [
      { key: 'geral', name: 'Visão Geral', icon: 'gauge', href: '/carro', fixed: true },
      { key: 'manutencao', name: 'Manutenção', icon: 'wrench', href: '/carro/manutencao' },
      { key: 'gasolina', name: 'Gasolina', icon: 'fuel', href: '/carro/gasolina' },
      { key: 'financiamento', name: 'Financiamento', icon: 'landmark', href: '/carro/financiamento' },
      { key: 'ipva', name: 'IPVA + Licenciamento', icon: 'file-text', href: '/carro/ipva' },
      { key: 'seguro', name: 'Seguro', icon: 'shield', href: '/carro/seguro' },
    ],
    implemented: true,
    defaultEnabled: false,
  },
  {
    key: 'todos',
    name: 'TO DOs',
    description: 'Lista de tarefas e rotinas do dia a dia.',
    icon: 'list-checks',
    href: '/todos',
    children: [
      { key: 'hoje', name: 'Hoje', icon: 'calendar-check', href: '/todos', fixed: true },
      { key: 'em-breve', name: 'Em Breve', icon: 'calendar-days', href: '/todos/em-breve' },
      { key: 'relatorios', name: 'Relatórios', icon: 'bar-chart', href: '/todos/relatorios' },
    ],
    implemented: true,
    defaultEnabled: false,
  },
  {
    key: 'habitos',
    name: 'Hábitos',
    description: 'Rotinas diárias, sequências e constância.',
    icon: 'flame',
    href: '/habitos',
    children: [
      { key: 'habitos-hoje', name: 'Hoje', icon: 'calendar-check', href: '/habitos', fixed: true },
      { key: 'habitos-historico', name: 'Histórico', icon: 'calendar-days', href: '/habitos/historico' },
      { key: 'habitos-relatorios', name: 'Relatórios', icon: 'bar-chart', href: '/habitos/relatorios' },
    ],
    implemented: true,
    defaultEnabled: true,
  },
  {
    key: 'listas',
    name: 'Listas',
    description: 'Metas, compras, estudos e outras listas para marcar.',
    icon: 'list-todo',
    href: '/listas',
    children: [
      { key: 'listas-geral', name: 'Visão Geral', icon: 'list-todo', href: '/listas', fixed: true },
      { key: 'listas-metas', name: 'Metas', icon: 'target', href: '/listas/metas' },
      { key: 'listas-compras', name: 'Compras', icon: 'shopping-cart', href: '/listas/compras' },
      { key: 'listas-estudos', name: 'Estudos', icon: 'graduation-cap', href: '/listas/estudos' },
    ],
    implemented: true,
    defaultEnabled: true,
  },
  {
    key: 'leitura',
    name: 'Leitura',
    description: 'Livros, metas de leitura e anotações.',
    icon: 'book-open',
    href: '/leitura',
    implemented: false,
    defaultEnabled: false,
  },
];

export const childKey = (moduleKey: string, key: string) => `${moduleKey}.${key}`;

export const findSubmodule = (compositeKey: string) => {
  const [moduleKey, key] = compositeKey.split('.');
  const parent = MODULE_CATALOG.find((module) => module.key === moduleKey);
  const child = parent?.children?.find((item) => item.key === key);
  return parent && child ? { parent, child } : undefined;
};

export const findModule = (key: string) => MODULE_CATALOG.find((module) => module.key === key);

export const findModuleByHref = (slug: string) => MODULE_CATALOG.find((module) => module.href === `/${slug}`);
