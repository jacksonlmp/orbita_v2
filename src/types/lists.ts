export const LIST_TYPES = ['GOALS', 'SHOPPING', 'STUDY', 'SIMPLE'] as const;

export type ListType = (typeof LIST_TYPES)[number];

export interface ListItemDTO {
  id: string;
  title: string;
  done: boolean;
  quantity: string | null;
  target: number | null;
  current: number;
  children: ListItemDTO[];
}

export interface ListProgress {
  done: number;
  total: number;
  percent: number;
}

export interface ListStep {
  title: string;
  group: string | null;
}

export interface ListDTO {
  id: string;
  name: string;
  type: ListType;
  color: string;
  dueDate: string | null;
  createdDay: string;
  progress: ListProgress;
  next: ListStep | null;
}

export interface ListDetailDTO extends ListDTO {
  items: ListItemDTO[];
}
