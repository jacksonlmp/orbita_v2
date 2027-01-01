'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { CalendarClock, DollarSign, TrendingDown, Wallet } from 'lucide-react';
import { ActivityChart } from '@/components/dashboard/activity-chart';
import { Hero } from '@/components/dashboard/hero';
import { MiniCalendar } from '@/components/dashboard/mini-calendar';
import { RecentEntries } from '@/components/dashboard/recent-entries';
import { StatCard } from '@/components/dashboard/stat-card';
import { UpcomingList } from '@/components/dashboard/upcoming-list';
import { CardsOverview } from '@/components/dashboard/cards-overview';
import { HabitsSummary } from '@/components/dashboard/habits-summary';
import { ListsSummary } from '@/components/dashboard/lists-summary';
import { LoansOverview } from '@/components/dashboard/loans-overview';
import { CarSummary } from '@/components/dashboard/car-overview';
import { FuelSummary } from '@/components/dashboard/fuel-summary';
import { ProjectsSummary } from '@/components/dashboard/projects-summary';
import { TodoSummary } from '@/components/dashboard/todo-summary';
import { useProjectsOverview } from '@/hooks/projects';
import { useOccurrences, useToggleOccurrence } from '@/hooks/todos';
import { InsuranceSummary } from '@/components/dashboard/insurance-summary';
import { MaintenanceSummary } from '@/components/dashboard/maintenance-summary';
import { useCarOverview, useFuelMonth, useInsurances, useMaintenance } from '@/hooks/car';
import { useHabits } from '@/hooks/habits';
import { useLists } from '@/hooks/lists';
import { useLoans } from '@/hooks/loans';
import { ValeCard } from '@/components/dashboard/vale-card';
import { useCards, useVale } from '@/hooks/cards';
import { GlassCard } from '@/components/ui/glass-card';
import { useEntries, useFlow, useModules, useSummary, useUpcoming } from '@/hooks/finance';
import { useDashboardLayout } from '@/hooks/dashboard';
import type { WidgetId, WidgetSize } from '@/domain/dashboard/layout';
import { addDays } from '@/domain/todos/schedule';
import { addMonths, currentMonthKey, monthLong, todayISO } from '@/lib/dates';
import { formatBRL } from '@/lib/money';

const SPANS: Record<WidgetSize, string> = {
  3: 'sm:col-span-6 xl:col-span-3',
  4: 'lg:col-span-6 xl:col-span-4',
  6: 'lg:col-span-6',
  8: 'xl:col-span-8',
  12: '',
};

export default function DashboardPage() {
  const { data: layout } = useDashboardLayout();
  const month = currentMonthKey();
  const year = Number(month.slice(0, 4));
  const { data: summary } = useSummary(month);
  const { data: yearFlow } = useFlow(`${year}-01`, `${year}-12`);
  const { data: recentFlow } = useFlow(addMonths(month, -5), month);
  const { data: upcoming } = useUpcoming(5);
  const { data: entries } = useEntries(month);
  const { data: vale } = useVale(month);
  const { data: cards } = useCards();
  const { data: loans } = useLoans();
  const { data: modules } = useModules();
  const carEnabled = modules?.some((item) => item.key === 'carro' && item.enabled) ?? false;
  const fuelEnabled =
    modules?.some(
      (item) =>
        item.key === 'carro' &&
        item.enabled &&
        item.children.some((child) => child.key === 'gasolina' && child.enabled),
    ) ?? false;
  const { data: fuel } = useFuelMonth(month);
  const maintenanceEnabled =
    modules?.some(
      (item) =>
        item.key === 'carro' &&
        item.enabled &&
        item.children.some((child) => child.key === 'manutencao' && child.enabled),
    ) ?? false;
  const insuranceEnabled =
    modules?.some(
      (item) =>
        item.key === 'carro' &&
        item.enabled &&
        item.children.some((child) => child.key === 'seguro' && child.enabled),
    ) ?? false;
  const { data: insurances } = useInsurances();
  const todosEnabled = modules?.some((item) => item.key === 'todos' && item.enabled) ?? false;
  const projectsEnabled = modules?.some((item) => item.key === 'projetos' && item.enabled) ?? false;
  const { data: projectsOverview } = useProjectsOverview(projectsEnabled);
  const habitsEnabled = modules?.some((item) => item.key === 'habitos' && item.enabled) ?? false;
  const { data: habits } = useHabits(habitsEnabled);
  const listsEnabled = modules?.some((item) => item.key === 'listas' && item.enabled) ?? false;
  const { data: lists } = useLists(listsEnabled);
  const todayDay = todayISO();
  const { data: todos } = useOccurrences(todayDay, addDays(todayDay, 1), true);
  const toggleTodo = useToggleOccurrence();
  const { data: car } = useCarOverview();
  const { data: maintenance } = useMaintenance();

  const incomeSeries = recentFlow?.map((point) => point.incomeCents);
  const expenseSeries = recentFlow?.map((point) => point.expenseCents);
  const resultSeries = recentFlow?.map((point) => point.incomeCents - point.expenseCents);

  if (!layout) return <GlassCard className="h-40 animate-pulse" />;

  const widgets: Record<WidgetId, React.ReactNode> = {
    banner: (
      <Hero
        pendingCount={summary?.pendingCount ?? null}
        monthLabel={monthLong(month)}
        banner={layout.banner}
      />
    ),
    balance: (
      <StatCard
        label="Saldo consolidado"
        value={summary ? formatBRL(summary.balanceCents) : '—'}
        icon={<Wallet size={20} />}
        trend={summary?.balanceChangePct}
        trendLabel={
          summary?.balanceChangePct == null
            ? undefined
            : `${summary.balanceChangePct >= 0 ? '+' : ''}${summary.balanceChangePct.toFixed(1).replace('.', ',')}% vs mês anterior`
        }
        series={resultSeries}
        color="#34D399"
      />
    ),
    income: (
      <StatCard
        label="Receitas do mês"
        value={summary ? formatBRL(summary.incomeCents) : '—'}
        icon={<DollarSign size={20} />}
        series={incomeSeries}
        color="#60A5FA"
      />
    ),
    expense: (
      <StatCard
        label="Gastos do mês"
        value={summary ? formatBRL(summary.expenseCents) : '—'}
        icon={<TrendingDown size={20} />}
        series={expenseSeries}
        color="#A78BFA"
      />
    ),
    due: (
      <StatCard
        label="A vencer no mês"
        value={summary ? formatBRL(summary.pendingExpenseCents) : '—'}
        icon={<CalendarClock size={20} />}
        trendLabel={summary ? `${summary.pendingCount} pendente(s)` : undefined}
      />
    ),
    activity: yearFlow ? (
      <ActivityChart data={yearFlow} year={year} />
    ) : (
      <GlassCard className="h-[360px] animate-pulse" />
    ),
    upcoming: <UpcomingList entries={upcoming} />,
    vale: <ValeCard vale={vale} />,
    cards: <CardsOverview cards={cards} entries={entries} />,
    loans: <LoansOverview loans={loans} />,
    car: carEnabled && <CarSummary data={car} />,
    fuel: fuelEnabled && <FuelSummary month={month} data={fuel} />,
    maintenance: maintenanceEnabled && <MaintenanceSummary items={maintenance} />,
    insurance: insuranceEnabled && <InsuranceSummary policies={insurances} />,
    projects: projectsEnabled && <ProjectsSummary data={projectsOverview} />,
    todos: todosEnabled && (
      <TodoSummary items={todos} today={todayDay} onToggle={(item) => toggleTodo.mutate(item)} />
    ),
    habits: habitsEnabled && <HabitsSummary habits={habits} />,
    lists: listsEnabled && <ListsSummary lists={lists} />,
    recent: <RecentEntries entries={entries} />,
    calendar: <MiniCalendar month={month} entries={entries} />,
  };
  const shown = layout.widgets.filter((widget) => widget.visible && widgets[widget.id]);

  return (
    <div className="dashboard grid grid-cols-12 gap-4">
      {shown.length === 0 && (
        <p className="col-span-12 py-16 text-center text-gray-400">
          Todos os cards estão ocultos. Ative os que quiser em{' '}
          <Link href="/modulos" className="text-blue-300 underline">
            Gerenciar Módulos
          </Link>
          .
        </p>
      )}
      {shown.map((widget) => (
        <div
          key={widget.id}
          className={clsx(
            'col-span-12 min-w-0 [container-type:inline-size] [&>*]:h-full',
            SPANS[widget.size],
          )}
        >
          {widgets[widget.id]}
        </div>
      ))}
    </div>
  );
}
