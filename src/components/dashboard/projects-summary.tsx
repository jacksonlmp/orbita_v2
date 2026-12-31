import { ArrowRight, Flag } from 'lucide-react';
import Link from 'next/link';
import { ProgressBar } from '@/components/projects/progress-bar';
import { CardHeader, GlassCard } from '@/components/ui/glass-card';
import { formatDateBR } from '@/lib/dates';
import type { ProjectsOverviewDTO } from '@/types/projects';

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`mt-1 text-lg font-bold ${tone ?? 'text-white'}`}>{value}</p>
    </div>
  );
}

export function ProjectsSummary({ data }: { data: ProjectsOverviewDTO | undefined }) {
  const projects = data?.activeProjects ?? [];

  return (
    <GlassCard className="p-4">
      <CardHeader
        title="Projetos"
        subtitle="Projetos ativos e próximos marcos"
        action={
          <Link href="/projetos" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white">
            Ver tudo <ArrowRight size={12} />
          </Link>
        }
      />
      {data && projects.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">Nenhum projeto ativo.</p>
      ) : (
        <div className="grid gap-x-12 gap-y-4 [@container(min-width:46rem)]:grid-cols-[1fr_1.6fr]">
          <div className="grid grid-cols-3 content-start gap-4 [@container(min-width:46rem)]:grid-cols-1 [@container(min-width:46rem)]:gap-3">
            <Stat label="Ativos" value={projects.length} />
            <Stat
              label="Cartões atrasados"
              value={data?.overdueCards ?? 0}
              tone={data?.overdueCards ? 'text-red-400' : undefined}
            />
            <Stat label="Notas" value={data?.noteCount ?? 0} />
          </div>
          <div className="space-y-4">
            <ul className="space-y-3">
              {projects.slice(0, 4).map((project) => (
                <li key={project.id}>
                  <Link href={`/projetos/${project.id}`} className="block">
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2 text-gray-100">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="truncate">{project.name}</span>
                      </span>
                      <span className="shrink-0 text-xs text-gray-400">
                        {Math.round(project.progress * 100)}%
                      </span>
                    </div>
                    <ProgressBar value={project.progress} color={project.color} />
                  </Link>
                </li>
              ))}
            </ul>
            {(data?.upcomingMilestones.length ?? 0) > 0 && (
              <ul className="space-y-2 border-t border-white/10 pt-3">
                {data?.upcomingMilestones.slice(0, 3).map((milestone) => (
                  <li key={milestone.id} className="flex items-center gap-2 text-sm">
                    <Flag size={12} style={{ color: milestone.projectColor }} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-gray-200">{milestone.title}</span>
                    <span className="shrink-0 text-xs text-gray-400">{formatDateBR(milestone.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
}
