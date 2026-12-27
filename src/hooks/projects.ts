'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { moveInList } from '@/domain/projects/ordering';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type {
  BoardDTO,
  BoardSummaryDTO,
  GraphDTO,
  MilestoneDTO,
  NoteDetailDTO,
  NoteListItemDTO,
  ProjectDTO,
  ProjectReportDTO,
  ProjectsOverviewDTO,
} from '@/types/projects';
import { resolveMessage, type SuccessMessage } from './finance';

export const useProjects = () =>
  useQuery({ queryKey: ['projects', 'list'], queryFn: () => api<ProjectDTO[]>('/api/projects') });

export const useProject = (id: string) =>
  useQuery({ queryKey: ['projects', 'detail', id], queryFn: () => api<ProjectDTO>(`/api/projects/${id}`) });

export const useProjectsOverview = (enabled = true) =>
  useQuery({
    queryKey: ['projects', 'overview'],
    queryFn: () => api<ProjectsOverviewDTO>('/api/projects/overview'),
    enabled,
  });

export const useNotes = (projectId?: string) =>
  useQuery({
    queryKey: ['projects', 'notes', projectId ?? 'all'],
    queryFn: () => api<NoteListItemDTO[]>(`/api/projects/notes${projectId ? `?projectId=${projectId}` : ''}`),
  });

export const useNote = (id: string | null) =>
  useQuery({
    queryKey: ['projects', 'note', id],
    queryFn: () => api<NoteDetailDTO>(`/api/projects/notes/${id}`),
    enabled: !!id,
  });

export const useBoards = (projectId: string | null) =>
  useQuery({
    queryKey: ['projects', 'boards', projectId],
    queryFn: () => api<BoardSummaryDTO[]>(`/api/projects/boards?projectId=${projectId}`),
    enabled: !!projectId,
  });

export const useBoard = (id: string | null) =>
  useQuery({
    queryKey: ['projects', 'board', id],
    queryFn: () => api<BoardDTO>(`/api/projects/boards/${id}`),
    enabled: !!id,
  });

export const useMilestones = (projectId?: string) =>
  useQuery({
    queryKey: ['projects', 'milestones', projectId ?? 'all'],
    queryFn: () =>
      api<MilestoneDTO[]>(`/api/projects/milestones${projectId ? `?projectId=${projectId}` : ''}`),
  });

export const useGraph = (projectId: string | undefined, cards: boolean) =>
  useQuery({
    queryKey: ['projects', 'graph', projectId ?? 'all', cards],
    queryFn: () =>
      api<GraphDTO>(
        `/api/projects/graph?${new URLSearchParams({ ...(projectId ? { projectId } : {}), cards: cards ? '1' : '0' })}`,
      ),
    placeholderData: (previous) => previous,
  });

export const useProjectReport = (from: string, to: string) =>
  useQuery({
    queryKey: ['projects', 'report', from, to],
    queryFn: () => api<ProjectReportDTO>(`/api/projects/report?from=${from}&to=${to}`),
    placeholderData: (previous) => previous,
  });

export function useProjectMutation<TVariables, TResult = unknown>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  successMessage: SuccessMessage<TVariables> | null,
) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: async (_result, variables) => {
      await client.invalidateQueries({ queryKey: ['projects'] });
      if (successMessage) toast.success(resolveMessage(successMessage, variables));
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useMoveCard(boardId: string) {
  const client = useQueryClient();
  const toast = useToast();
  const key = ['projects', 'board', boardId];
  return useMutation({
    mutationFn: (variables: { cardId: string; columnId: string; index: number }) =>
      api('/api/projects/cards/move', { method: 'PUT', body: variables }),
    onMutate: async ({ cardId, columnId, index }) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<BoardDTO>(key);
      if (previous) {
        const card = previous.columns.flatMap((column) => column.cards).find((item) => item.id === cardId);
        if (card) {
          client.setQueryData<BoardDTO>(key, {
            ...previous,
            columns: previous.columns.map((column) => {
              const without = column.cards.filter((item) => item.id !== cardId);
              if (column.id !== columnId) return { ...column, cards: without };
              const order = moveInList(
                without.map((item) => item.id),
                cardId,
                index,
              );
              const pool = new Map([...without, { ...card, columnId }].map((item) => [item.id, item]));
              return { ...column, cards: order.map((id) => pool.get(id)!) };
            }),
          });
        }
      }
      return { previous };
    },
    onError: (error: Error, _variables, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      toast.error(error.message);
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['projects'] }),
  });
}
