import { CalendarClock, FileText, KanbanSquare } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Countdown } from '@/components/ui/countdown';
import { GlassCard } from '@/components/ui/glass-card';
import { formatDateBR } from '@/lib/dates';
import { PROJECT_STATUS_LABEL, type ProjectDTO } from '@/types/projects';
import { statusTone } from './constants';
import { ProgressBar } from './progress-bar';

export function ProjectCard({ project }: { project: ProjectDTO }) {
  return (
    <Link href={`/projetos/${project.id}`} className="block">
      <GlassCard className="flex h-full flex-col gap-4 p-5 transition hover:bg-white/[0.07]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
            <h3 className="truncate text-lg font-semibold text-white">{project.name}</h3>
          </div>
          <Badge tone={statusTone[project.status]}>{PROJECT_STATUS_LABEL[project.status]}</Badge>
        </div>
        <p className="line-clamp-2 min-h-[2.8rem] text-sm text-gray-400">
          {project.description ?? 'Sem descrição'}
        </p>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs text-gray-400">
            <span>Progresso</span>
            <span className="font-medium text-gray-200">{Math.round(project.progress * 100)}%</span>
          </div>
          <ProgressBar value={project.progress} color={project.color} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <KanbanSquare size={14} /> {project.doneCardCount}/{project.cardCount} cartões
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText size={14} /> {project.noteCount} {project.noteCount === 1 ? 'nota' : 'notas'}
          </span>
          {project.overdueCardCount > 0 && (
            <span className="text-red-400">{project.overdueCardCount} atrasado(s)</span>
          )}
        </div>
        {project.dueDate && project.status !== 'DONE' && project.status !== 'ARCHIVED' && (
          <Countdown date={project.dueDate} />
        )}
        {(project.nextMilestone || project.dueDate) && (
          <p className="flex items-center gap-1.5 border-t border-white/10 pt-3 text-xs text-gray-400">
            <CalendarClock size={14} />
            {project.nextMilestone
              ? `${project.nextMilestone.title} · ${formatDateBR(project.nextMilestone.date)}`
              : `Prazo ${formatDateBR(project.dueDate!)}`}
          </p>
        )}
      </GlassCard>
    </Link>
  );
}
