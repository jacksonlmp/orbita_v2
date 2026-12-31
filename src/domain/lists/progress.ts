import type { ListItemDTO, ListProgress, ListStep } from '@/types/lists';

export interface FlatItem {
  id: string;
  parentId: string | null;
  title: string;
  done: boolean;
  position: number;
  quantity: string | null;
  target: number | null;
  current: number;
}

export function buildTree(items: FlatItem[]): ListItemDTO[] {
  const sorted = [...items].sort((a, b) => a.position - b.position);
  const toNode = (item: FlatItem): ListItemDTO => {
    const children = sorted.filter((other) => other.parentId === item.id).map(toNode);
    return {
      id: item.id,
      title: item.title,
      done: children.length > 0 ? children.every((child) => child.done) : item.done,
      quantity: item.quantity,
      target: item.target,
      current: item.current,
      children,
    };
  };
  return sorted.filter((item) => item.parentId === null).map(toNode);
}

const leaves = (items: ListItemDTO[]): ListItemDTO[] =>
  items.flatMap((item) => (item.children.length > 0 ? leaves(item.children) : [item]));

const fraction = (item: ListItemDTO) => (item.done ? 1 : item.target ? item.current / item.target : 0);

export function progressOf(items: ListItemDTO[]): ListProgress {
  const all = leaves(items);
  const sum = all.reduce((total, item) => total + fraction(item), 0);
  return {
    done: all.filter((item) => item.done).length,
    total: all.length,
    percent: all.length === 0 ? 0 : Math.floor((sum / all.length) * 100),
  };
}

export function nextStep(items: ListItemDTO[], group: string | null = null): ListStep | null {
  for (const item of items) {
    if (item.done) continue;
    if (item.children.length === 0) return { title: item.title, group };
    return nextStep(item.children, item.title);
  }
  return null;
}
