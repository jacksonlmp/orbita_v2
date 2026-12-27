import type { TagDTO } from './todos';

export const PROJECT_STATUSES = ['ACTIVE', 'PAUSED', 'DONE', 'ARCHIVED'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  ACTIVE: 'Ativo',
  PAUSED: 'Pausado',
  DONE: 'Concluído',
  ARCHIVED: 'Arquivado',
};

export interface MilestoneDTO {
  id: string;
  projectId: string;
  title: string;
  date: string;
  done: boolean;
}

export interface ProjectDTO {
  id: string;
  name: string;
  description: string | null;
  color: string;
  status: ProjectStatus;
  startDate: string | null;
  dueDate: string | null;
  progress: number;
  cardCount: number;
  doneCardCount: number;
  overdueCardCount: number;
  noteCount: number;
  milestoneCount: number;
  doneMilestoneCount: number;
  nextMilestone: { id: string; title: string; date: string } | null;
  updatedAt: string;
}

export interface ProjectInput {
  name: string;
  description: string | null;
  color: string;
  status: ProjectStatus;
  startDate: string | null;
  dueDate: string | null;
}

export interface NoteListItemDTO {
  id: string;
  projectId: string;
  title: string;
  pinned: boolean;
  snippet: string;
  linkCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NoteLinkRefDTO {
  id: string;
  title: string;
  projectId: string;
}

export interface OutgoingLinkDTO {
  title: string;
  noteId: string | null;
}

export interface NoteDetailDTO {
  id: string;
  projectId: string;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  backlinks: NoteLinkRefDTO[];
  outgoing: OutgoingLinkDTO[];
}

export interface NoteInput {
  projectId: string;
  title: string;
  content: string;
  pinned: boolean;
}

export interface BoardCardDTO {
  id: string;
  columnId: string;
  title: string;
  description: string | null;
  priority: number;
  dueDate: string | null;
  noteId: string | null;
  noteTitle: string | null;
  tags: TagDTO[];
  doneAt: string | null;
  overdue: boolean;
}

export interface BoardColumnDTO {
  id: string;
  name: string;
  isDone: boolean;
  cards: BoardCardDTO[];
}

export interface BoardDTO {
  id: string;
  projectId: string;
  name: string;
  columns: BoardColumnDTO[];
}

export interface BoardSummaryDTO {
  id: string;
  projectId: string;
  name: string;
  cardCount: number;
}

export interface CardInput {
  columnId: string;
  title: string;
  description: string | null;
  priority: number;
  dueDate: string | null;
  noteId: string | null;
  tagIds: string[];
}

export type GraphNodeType = 'project' | 'note' | 'card' | 'ghost';

export interface GraphNodeDTO {
  id: string;
  type: GraphNodeType;
  label: string;
  refId: string;
  projectId: string | null;
  color: string;
  degree: number;
}

export interface GraphEdgeDTO {
  source: string;
  target: string;
  kind: 'member' | 'link' | 'card';
}

export interface GraphDTO {
  nodes: GraphNodeDTO[];
  edges: GraphEdgeDTO[];
}

export interface ProjectReportDTO {
  from: string;
  to: string;
  activeProjects: number;
  completedCards: number;
  overdueCards: number;
  notesCreated: number;
  weeks: { weekStart: string; count: number }[];
  projects: { id: string; name: string; color: string; progress: number; done: number; total: number }[];
  stalled: { id: string; name: string; color: string; daysIdle: number }[];
}

export interface ProjectsOverviewDTO {
  activeProjects: ProjectDTO[];
  upcomingMilestones: (MilestoneDTO & { projectName: string; projectColor: string })[];
  overdueCards: number;
  noteCount: number;
}
