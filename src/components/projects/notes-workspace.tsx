'use client';

import clsx from 'clsx';
import { FilePlus2, Pin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { useNotes, useProjectMutation, useProjects } from '@/hooks/projects';
import { api } from '@/lib/api';
import { NoteEditor } from './note-editor';

export function NotesWorkspace({
  projectId,
  selectedId,
  onSelect,
}: {
  projectId?: string;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const { data: projects } = useProjects();
  const { data: notes } = useNotes(projectId);
  const [search, setSearch] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newProject, setNewProject] = useState('');
  const [error, setError] = useState<string | null>(null);

  const projectById = useMemo(
    () => new Map((projects ?? []).map((project) => [project.id, project])),
    [projects],
  );
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (notes ?? []).filter(
      (note) =>
        (!filterProject || note.projectId === filterProject) &&
        (!term || note.title.toLowerCase().includes(term) || note.snippet.toLowerCase().includes(term)),
    );
  }, [notes, search, filterProject]);

  const create = useProjectMutation(
    (input: { projectId: string; title: string }) =>
      api<{ id: string }>('/api/projects/notes', {
        method: 'POST',
        body: { ...input, content: '', pinned: false },
      }),
    'Nota criada',
  );

  const openCreate = () => {
    setNewTitle('');
    setError(null);
    setNewProject(
      projectId ?? filterProject ?? projects?.find((item) => item.status !== 'ARCHIVED')?.id ?? '',
    );
    setCreating(true);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    create.mutate(
      { projectId: projectId ?? newProject, title: newTitle },
      {
        onSuccess: (result) => {
          setCreating(false);
          onSelect(result.id);
        },
        onError: (err) => setError(err.message),
      },
    );
  };

  const noProjects = projects && projects.length === 0;

  return (
    <div className="grid min-h-[560px] gap-4 lg:grid-cols-[300px_1fr]">
      <GlassCard className="flex max-h-[calc(100vh-12rem)] min-h-[360px] flex-col gap-3 p-3">
        <Button variant="primary" onClick={openCreate} disabled={noProjects}>
          <FilePlus2 size={16} /> Nova nota
        </Button>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            className="field h-10 pl-9 text-sm"
            placeholder="Buscar notas"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {!projectId && (
          <select
            className="field h-10 text-sm"
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
          >
            <option value="">Todos os projetos</option>
            {projects?.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        )}
        <div className="-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1">
          {visible.map((note) => {
            const owner = projectById.get(note.projectId);
            return (
              <button
                key={note.id}
                type="button"
                onClick={() => onSelect(note.id)}
                className={clsx(
                  'block w-full rounded-xl border px-3 py-2.5 text-left transition',
                  selectedId === note.id
                    ? 'border-accent/40 bg-accent/15'
                    : 'border-transparent hover:bg-white/5',
                )}
              >
                <span className="flex items-center gap-2">
                  {note.pinned && <Pin size={12} className="shrink-0 text-amber-400" />}
                  <span className="truncate text-sm font-medium text-gray-100">{note.title}</span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-gray-500">
                  {note.snippet || 'Nota vazia'}
                </span>
                {!projectId && owner && (
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: owner.color }} />
                    {owner.name}
                  </span>
                )}
              </button>
            );
          })}
          {notes && visible.length === 0 && (
            <p className="px-2 py-8 text-center text-sm text-gray-500">
              {notes.length === 0 ? 'Nenhuma nota ainda.' : 'Nada encontrado.'}
            </p>
          )}
        </div>
      </GlassCard>

      <GlassCard className="min-w-0 p-5">
        {selectedId ? (
          <NoteEditor
            key={selectedId}
            noteId={selectedId}
            onOpenNote={onSelect}
            onDeleted={() => onSelect(null)}
          />
        ) : (
          <div className="flex h-full min-h-[360px] flex-col items-center justify-center gap-2 text-center">
            <p className="text-gray-300">Selecione uma nota ou crie uma nova.</p>
            <p className="max-w-sm text-sm text-gray-500">
              Escreva <code className="rounded bg-white/10 px-1">[[Título]]</code> dentro de uma nota para
              ligá-la a outra — as conexões aparecem no grafo.
            </p>
          </div>
        )}
      </GlassCard>

      <Modal open={creating} onClose={() => setCreating(false)} title="Nova nota">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Título">
            <input
              className="field"
              value={newTitle}
              maxLength={120}
              autoFocus
              required
              onChange={(event) => setNewTitle(event.target.value)}
            />
          </Field>
          {!projectId && (
            <Field label="Projeto">
              <select
                className="field"
                value={newProject}
                onChange={(event) => setNewProject(event.target.value)}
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
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setCreating(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={create.isPending || !newTitle.trim()}>
              Criar nota
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
