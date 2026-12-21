'use client';

import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { useProjectMutation } from '@/hooks/projects';
import { api } from '@/lib/api';
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL, type ProjectDTO, type ProjectInput } from '@/types/projects';
import { PROJECT_COLORS } from './constants';

const empty: ProjectInput = {
  name: '',
  description: null,
  color: PROJECT_COLORS[0],
  status: 'ACTIVE',
  startDate: null,
  dueDate: null,
};

export function ProjectForm({
  open,
  project,
  onClose,
  onSaved,
}: {
  open: boolean;
  project?: ProjectDTO | null;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const [form, setForm] = useState<ProjectInput>(empty);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      project
        ? {
            name: project.name,
            description: project.description,
            color: project.color,
            status: project.status,
            startDate: project.startDate,
            dueDate: project.dueDate,
          }
        : empty,
    );
  }, [open, project]);

  const save = useProjectMutation(
    (input: ProjectInput) =>
      project
        ? api<{ id: string }>(`/api/projects/${project.id}`, { method: 'PATCH', body: input })
        : api<{ id: string }>('/api/projects', { method: 'POST', body: input }),
    project ? 'Projeto atualizado' : 'Projeto criado',
  );

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    save.mutate(form, {
      onSuccess: (result) => {
        onSaved?.(result.id);
        onClose();
      },
      onError: (err) => setError(err.message),
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={project ? 'Editar projeto' : 'Novo projeto'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome">
          <input
            className="field"
            value={form.name}
            maxLength={80}
            autoFocus
            required
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </Field>
        <Field label="Descrição">
          <textarea
            className="field min-h-[88px] py-2.5"
            value={form.description ?? ''}
            maxLength={4000}
            onChange={(event) => setForm({ ...form, description: event.target.value || null })}
          />
        </Field>
        <div>
          <span className="label">Cor</span>
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Cor ${color}`}
                onClick={() => setForm({ ...form, color })}
                className={clsx(
                  'h-8 w-8 rounded-full border-2 transition',
                  form.color === color ? 'border-white' : 'border-transparent hover:border-white/40',
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Status">
            <select
              className="field"
              value={form.status}
              onChange={(event) => setForm({ ...form, status: event.target.value as ProjectInput['status'] })}
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {PROJECT_STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Início">
            <input
              type="date"
              className="field"
              value={form.startDate ?? ''}
              onChange={(event) => setForm({ ...form, startDate: event.target.value || null })}
            />
          </Field>
          <Field label="Prazo">
            <input
              type="date"
              className="field"
              value={form.dueDate ?? ''}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value || null })}
            />
          </Field>
        </div>
        <FormError message={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending || !form.name.trim()}>
            {project ? 'Salvar' : 'Criar projeto'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
