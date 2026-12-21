'use client';

import clsx from 'clsx';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { GlassCard } from '@/components/ui/glass-card';
import { BoardView } from '@/components/projects/board-view';
import { statusTone } from '@/components/projects/constants';
import { GraphView } from '@/components/projects/graph-view';
import { MilestonesPanel } from '@/components/projects/milestones-panel';
import { NotesWorkspace } from '@/components/projects/notes-workspace';
import { ProgressBar } from '@/components/projects/progress-bar';
import { ProjectForm } from '@/components/projects/project-form';
import { useProject, useProjectMutation } from '@/hooks/projects';
import { api } from '@/lib/api';
import { formatDateBR } from '@/lib/dates';
import { PROJECT_STATUS_LABEL } from '@/types/projects';

const TABS = [
  { key: 'resumo', label: 'Resumo' },
  { key: 'notas', label: 'Notas' },
  { key: 'quadros', label: 'Quadros' },
  { key: 'grafo', label: 'Grafo' },
] as const;

type Tab = (typeof TABS)[number]['key'];

const isTab = (value: string | null): value is Tab => TABS.some((tab) => tab.key === value);

function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const { data: project, error } = useProject(id);
  const [tab, setTab] = useState<Tab>(isTab(params.get('tab')) ? (params.get('tab') as Tab) : 'resumo');
  const [noteId, setNoteId] = useState<string | null>(params.get('note'));
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const remove = useProjectMutation<void>(
    () => api(`/api/projects/${id}`, { method: 'DELETE' }),
    'Projeto excluído',
  );

  const openNote = (target: string | null) => {
    setNoteId(target);
    if (target) setTab('notas');
  };

  if (error) {
    return (
      <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
        <p className="text-gray-300">Projeto não encontrado.</p>
        <Link href="/projetos" className="text-sm text-blue-300 hover:underline">
          Voltar para Projetos
        </Link>
      </GlassCard>
    );
  }
  if (!project) return <GlassCard className="h-64 animate-pulse" />;

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/projetos"
          className="mb-2 inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white"
        >
          <ArrowLeft size={14} /> Projetos
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
            <h1 className="truncate text-3xl font-bold tracking-tight text-white">{project.name}</h1>
            <Badge tone={statusTone[project.status]}>{PROJECT_STATUS_LABEL[project.status]}</Badge>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setEditing(true)}>
              <Pencil size={15} /> Editar
            </Button>
            <Button variant="danger" onClick={() => setConfirm(true)}>
              <Trash2 size={15} /> Excluir
            </Button>
          </div>
        </div>
      </div>

      <div className="flex gap-1 border-b border-white/10">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={clsx(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition',
              tab === item.key
                ? 'border-accent text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'resumo' && (
        <div className="grid gap-4 xl:grid-cols-3">
          <GlassCard className="space-y-5 p-5 xl:col-span-2">
            <div>
              <h2 className="mb-2 text-sm font-semibold text-gray-100">Sobre o projeto</h2>
              <p className="whitespace-pre-wrap text-base text-gray-300">
                {project.description ?? 'Sem descrição.'}
              </p>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-sm text-gray-400">
                <span>Progresso</span>
                <span className="font-medium text-gray-100">{Math.round(project.progress * 100)}%</span>
              </div>
              <ProgressBar value={project.progress} color={project.color} />
            </div>
            <dl className="grid gap-4 sm:grid-cols-4">
              {[
                ['Cartões', `${project.doneCardCount}/${project.cardCount}`],
                ['Atrasados', String(project.overdueCardCount)],
                ['Notas', String(project.noteCount)],
                ['Marcos', `${project.doneMilestoneCount}/${project.milestoneCount}`],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-gray-500">{label}</dt>
                  <dd className="mt-0.5 text-xl font-bold text-white">{value}</dd>
                </div>
              ))}
            </dl>
            {(project.startDate || project.dueDate) && (
              <p className="text-sm text-gray-400">
                {project.startDate && `Início ${formatDateBR(project.startDate)}`}
                {project.startDate && project.dueDate && ' · '}
                {project.dueDate && `Prazo ${formatDateBR(project.dueDate)}`}
              </p>
            )}
          </GlassCard>
          <MilestonesPanel projectId={id} />
        </div>
      )}
      {tab === 'notas' && <NotesWorkspace projectId={id} selectedId={noteId} onSelect={openNote} />}
      {tab === 'quadros' && <BoardView projectId={id} />}
      {tab === 'grafo' && <GraphView projectId={id} onOpenNote={openNote} />}

      <ProjectForm open={editing} project={project} onClose={() => setEditing(false)} />
      <ConfirmDelete
        open={confirm}
        title="Excluir projeto"
        message={`Excluir "${project.name}" com todas as notas, quadros e marcos? Isso não pode ser desfeito.`}
        pending={remove.isPending}
        onClose={() => setConfirm(false)}
        onConfirm={(onError) =>
          remove.mutate(undefined, {
            onSuccess: () => router.push('/projetos'),
            onError: (err) => onError(err.message),
          })
        }
      />
    </div>
  );
}

export default function ProjectDetailPage() {
  return (
    <Suspense>
      <ProjectPage />
    </Suspense>
  );
}
