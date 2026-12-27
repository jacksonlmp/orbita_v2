'use client';

import { FolderPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { Segmented } from '@/components/ui/form';
import { PageHeader } from '@/components/ui/page-header';
import { ProjectCard } from '@/components/projects/project-card';
import { ProjectForm } from '@/components/projects/project-form';
import { useProjects } from '@/hooks/projects';
import { PROJECT_STATUS_LABEL, type ProjectStatus } from '@/types/projects';

type Filter = 'OPEN' | ProjectStatus | 'ALL';

export default function ProjetosPage() {
  const { data: projects, isLoading } = useProjects();
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<Filter>('OPEN');

  const visible = useMemo(() => {
    const list = projects ?? [];
    if (filter === 'ALL') return list;
    if (filter === 'OPEN')
      return list.filter((project) => project.status === 'ACTIVE' || project.status === 'PAUSED');
    return list.filter((project) => project.status === filter);
  }, [projects, filter]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Projetos"
        subtitle="Visão Geral"
        action={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <FolderPlus size={16} /> Novo projeto
          </Button>
        }
      />

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'OPEN', label: 'Ativos' },
          { value: 'DONE', label: PROJECT_STATUS_LABEL.DONE },
          { value: 'ARCHIVED', label: PROJECT_STATUS_LABEL.ARCHIVED },
          { value: 'ALL', label: 'Todos' },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading && [0, 1, 2].map((index) => <GlassCard key={index} className="h-56 animate-pulse" />)}
        {visible.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>

      {projects && visible.length === 0 && (
        <GlassCard className="flex flex-col items-center gap-3 p-12 text-center">
          <p className="text-gray-300">
            {projects.length === 0 ? 'Você ainda não tem projetos.' : 'Nenhum projeto neste filtro.'}
          </p>
          {projects.length === 0 && (
            <Button variant="primary" onClick={() => setCreating(true)}>
              <FolderPlus size={16} /> Criar primeiro projeto
            </Button>
          )}
        </GlassCard>
      )}

      <ProjectForm open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
