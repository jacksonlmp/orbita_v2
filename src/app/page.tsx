'use client';

import { CalendarClock, DollarSign, TrendingDown, Wallet } from 'lucide-react';
import { ActivityChart } from '@/components/dashboard/activity-chart';
import { Hero } from '@/components/dashboard/hero';
import { MiniCalendar } from '@/components/dashboard/mini-calendar';
import { RecentEntries } from '@/components/dashboard/recent-entries';
import { StatCard } from '@/components/dashboard/stat-card';
import { UpcomingList } from '@/components/dashboard/upcoming-list';
import { CardsOverview } from '@/components/dashboard/cards-overview';
import { LoansOverview } from '@/components/dashboard/loans-overview';
import { CarSummary } from '@/components/dashboard/car-overview';
import { FuelSummary } from '@/components/dashboard/fuel-summary';
import { ProjectsSummary } from '@/components/dashboard/projects-summary';
import { TodoSummary } from '@/components/dashboard/todo-summary';
import { useProjectsOverview } from '@/hooks/projects';
import { useOccurrences, useToggleOccurrence } from '@/hooks/todos';
import { MaintenanceSummary } from '@/components/dashboard/maintenance-summary';
import { useCarOverview, useFuelMonth, useMaintenance } from '@/hooks/car';
import { useLoans } from '@/hooks/loans';
import { ValeCard } from '@/components/dashboard/vale-card';
import { useCards, useVale } from '@/hooks/cards';
import { GlassCard } from '@/components/ui/glass-card';
import { useEntries, useFlow, useModules, useSummary, useUpcoming } from '@/hooks/finance';
import { addDays } from '@/domain/todos/schedule';
import { addMonths, currentMonthKey, monthLong, todayISO } from '@/lib/dates';
import { formatBRL } from '@/lib/money';

export default function DashboardPage() {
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
  const todosEnabled = modules?.some((item) => item.key === 'todos' && item.enabled) ?? false;
  const projectsEnabled = modules?.some((item) => item.key === 'projetos' && item.enabled) ?? false;
  const { data: projectsOverview } = useProjectsOverview(projectsEnabled);
  const todayDay = todayISO();
  const { data: todos } = useOccurrences(todayDay, addDays(todayDay, 1), true);
  const toggleTodo = useToggleOccurrence();
  const { data: car } = useCarOverview();
  const { data: maintenance } = useMaintenance();

  const incomeSeries = recentFlow?.map((point) => point.incomeCents);
  const expenseSeries = recentFlow?.map((point) => point.expenseCents);
  const resultSeries = recentFlow?.map((point) => point.incomeCents - point.expenseCents);

  return (
    <div className="dashboard space-y-4">
      <Hero pendingCount={summary?.pendingCount ?? null} monthLabel={monthLong(month)} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Saldo consolidado"
          value={summary ? formatBRL(summary.balanceCents) : '—'}
          icon={<Wallet size={20} className="text-emerald-300" />}
          tint="bg-emerald-500/15"
          trend={summary?.balanceChangePct}
          trendLabel={
            summary?.balanceChangePct == null
              ? undefined
              : `${summary.balanceChangePct >= 0 ? '+' : ''}${summary.balanceChangePct.toFixed(1).replace('.', ',')}% vs mês anterior`
          }
          series={resultSeries}
          color="#34D399"
        />
        <StatCard
          label="Receitas do mês"
          value={summary ? formatBRL(summary.incomeCents) : '—'}
          icon={<DollarSign size={20} className="text-blue-300" />}
          tint="bg-blue-500/15"
          series={incomeSeries}
          color="#60A5FA"
        />
        <StatCard
          label="Gastos do mês"
          value={summary ? formatBRL(summary.expenseCents) : '—'}
          icon={<TrendingDown size={20} className="text-violet-300" />}
          tint="bg-violet-500/15"
          series={expenseSeries}
          color="#A78BFA"
        />
        <StatCard
          label="A vencer no mês"
          value={summary ? formatBRL(summary.pendingExpenseCents) : '—'}
          icon={<CalendarClock size={20} className="text-amber-300" />}
          tint="bg-amber-500/15"
          trendLabel={summary ? `${summary.pendingCount} pendente(s)` : undefined}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {yearFlow ? (
            <ActivityChart data={yearFlow} year={year} />
          ) : (
            <GlassCard className="h-[360px] animate-pulse" />
          )}
        </div>
        <UpcomingList entries={upcoming} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ValeCard vale={vale} />
        <CardsOverview cards={cards} entries={entries} />
        <div className="lg:col-span-2">
          <LoansOverview loans={loans} />
        </div>
        {carEnabled && (
          <div className="lg:col-span-2">
            <CarSummary data={car} />
          </div>
        )}
        {fuelEnabled && (
          <div className="lg:col-span-2">
            <FuelSummary month={month} data={fuel} />
          </div>
        )}
        {maintenanceEnabled && (
          <div className="lg:col-span-2">
            <MaintenanceSummary items={maintenance} />
          </div>
        )}
        {projectsEnabled && (
          <div className="lg:col-span-2">
            <ProjectsSummary data={projectsOverview} />
          </div>
        )}
        {todosEnabled && (
          <div className="lg:col-span-2">
            <TodoSummary items={todos} today={todayDay} onToggle={(item) => toggleTodo.mutate(item)} />
          </div>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentEntries entries={entries} />
        </div>
        <MiniCalendar month={month} entries={entries} />
      </div>
    </div>
  );
}
