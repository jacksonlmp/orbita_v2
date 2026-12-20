export interface TagDTO {
  id: string;
  name: string;
  color: string;
}

export interface OccurrenceDTO {
  key: string;
  taskId: string;
  day: string;
  title: string;
  description: string | null;
  priority: number;
  tags: TagDTO[];
  repeatDays: number[];
  date: string;
  deadline: string | null;
  completed: boolean;
  overdue: boolean;
}

export interface TaskInput {
  title: string;
  description: string | null;
  date: string;
  deadline: string | null;
  priority: number;
  tagIds: string[];
  repeatDays: number[];
}

export interface ReportTagDTO {
  id: string | null;
  name: string;
  color: string;
  count: number;
}

export interface ReportHistoryDTO {
  day: string;
  items: { id: string; title: string; tags: TagDTO[] }[];
}

export interface ReportDTO {
  from: string;
  to: string;
  total: number;
  averagePerDay: number;
  bestDay: { day: string; count: number } | null;
  streak: number;
  days: { day: string; count: number }[];
  byTag: ReportTagDTO[];
  history: ReportHistoryDTO[];
}
