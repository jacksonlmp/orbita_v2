'use client';

import clsx from 'clsx';
import { Flag, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { GlassCard, CardHeader } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { useMilestones, useProjectMutation, useProjects } from '@/hooks/projects';
import { api } from '@/lib/api';
import { formatDateBR, todayISO } from '@/lib/dates';
import type { MilestoneDTO } from '@/types/projects';

export function MilestonesPanel({ projectId }: { projectId?: string }) {
  const { data: projects } = useProjects();
  const { data: milestones } = useMilestones(projectId);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO());
  const [owner, setOwner] = useState('');
  const [error, setError] = useState<string | null>(null);
  const today = todayISO();

  const create = useProjectMutation(
    (input: { projectId: string; title: string; date: string }) =>
      api('/api/projects/milestones', { method: 'POST', body: input }),
    'Marco criado',
  );
  const toggle = useProjectMutation(
    (milestone: MilestoneDTO) =>
      api(`/api/projects/milestones/${milestone.id}`, { method: 'PATCH', body: { done: !milestone.done } }),
    null,
  );
  const remove = useProjectMutation(
    (id: string) => api(`/api/projects/milestones/${id}`, { method: 'DELETE' }),
    'Marco excluído',
  );

  const byId = new Map((projects ?? []).map((project) => [project.id, project]));
  const sorted = [...(milestones ?? [])].sort(
    (a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date),
  );

  const openForm = () => {
    setTitle('');
    setDate(todayISO());
    setError(null);
    setOwner(projectId ?? projects?.find((item) => item.status === 'ACTIVE')?.id ?? projects?.[0]?.id ?? '');
    setOpen(true);
  };

  return (
    <GlassCard className="p-5">
      <CardHeader
        title="Marcos"
        subtitle="Entregas e datas importantes"
        action={
          <Button className="h-9" onClick={openForm} disabled={!projects || projects.length === 0}>
            <Plus size={15} /> Novo marco
          </Button>
        }
      />
      {sorted.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">Nenhum marco definido.</p>
      ) : (
        <ul className="space-y-1">
          {sorted.map((milestone) => {
            const project = byId.get(milestone.projectId);
            const late = !milestone.done && milestone.date < today;
            return (
              <li
                key={milestone.id}
                className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5"
              >
                <input
                  type="checkbox"
                  aria-label={milestone.done ? 'Reabrir marco' : 'Concluir marco'}
                  className="h-4 w-4 accent-green-500"
                  checked={milestone.done}
                  onChange={() => toggle.mutate(milestone)}
                />
                <Flag size={14} style={{ color: project?.color ?? '#9CA3AF' }} className="shrink-0" />
                <span
                  className={clsx(
                    'min-w-0 flex-1 truncate text-sm',
                    milestone.done ? 'text-gray-500 line-through' : 'text-gray-100',
                  )}
                >
                  {milestone.title}
                  {!projectId && project && (
                    <span className="ml-2 text-xs text-gray-500">{project.name}</span>
                  )}
                </span>
                <span className={clsx('shrink-0 text-xs', late ? 'text-red-400' : 'text-gray-400')}>
                  {formatDateBR(milestone.date)}
                </span>
                <IconButton
                  aria-label="Excluir marco"
                  className="opacity-0 focus:opacity-100 group-hover:opacity-100"
                  onClick={() => remove.mutate(milestone.id)}
                >
                  <Trash2 size={14} />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Novo marco">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            create.mutate(
              { projectId: owner, title, date },
              { onSuccess: () => setOpen(false), onError: (err) => setError(err.message) },
            );
          }}
        >
          <Field label="Título">
            <input
              className="field"
              autoFocus
              required
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            {!projectId && (
              <Field label="Projeto">
                <select
                  className="field"
                  value={owner}
                  onChange={(event) => setOwner(event.target.value)}
                  required
                >
                  {projects?.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Data">
              <input
                type="date"
                className="field"
                required
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
          </div>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={create.isPending || !title.trim()}>
              Criar marco
            </Button>
          </div>
        </form>
      </Modal>
    </GlassCard>
  );
}
