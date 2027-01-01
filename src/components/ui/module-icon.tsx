import {
  Activity,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  FileText,
  Fuel,
  Gauge,
  Landmark,
  Wrench,
  BookOpen,
  Car,
  CreditCard,
  Ticket,
  FolderKanban,
  GanttChart,
  Kanban,
  Network,
  ListChecks,
  ListTodo,
  Flame,
  Target,
  ShoppingCart,
  GraduationCap,
  PiggyBank,
  Puzzle,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  wallet: Wallet,
  activity: Activity,
  'credit-card': CreditCard,
  ticket: Ticket,
  landmark: Landmark,
  'calendar-check': CalendarCheck,
  'calendar-days': CalendarDays,
  'bar-chart': BarChart3,
  gauge: Gauge,
  wrench: Wrench,
  fuel: Fuel,
  'file-text': FileText,
  'folder-kanban': FolderKanban,
  network: Network,
  kanban: Kanban,
  'gantt-chart': GanttChart,
  car: Car,
  'list-checks': ListChecks,
  'list-todo': ListTodo,
  flame: Flame,
  target: Target,
  'shopping-cart': ShoppingCart,
  'graduation-cap': GraduationCap,
  'book-open': BookOpen,
  shield: ShieldCheck,
  'piggy-bank': PiggyBank,
};

export function ModuleIcon({
  name,
  size = 18,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const Icon = icons[name] ?? Puzzle;
  return <Icon size={size} className={className} />;
}
