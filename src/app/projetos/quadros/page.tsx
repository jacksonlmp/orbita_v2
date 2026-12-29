'use client';

import { useState } from 'react';
import { GlassCard } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { BoardView } from '@/components/projects/board-view';
import { useProjects } from '@/hooks/projects';

export default function QuadrosPage() {
  const { data: projects } = useProjects();
  const [selected, setSelected] = useState('');
  const available = (projects ?? []).filter((project) => project.status !== 'ARCHIVED');
  const projectId = available.some((project) => project.id === selected)
    ? selected
    : (available[0]?.id ?? null);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Projetos"
        subtitle="Quadros"
        action={
          available.length > 0 ? (
            <select
              aria-label="Projeto"
              className="field h-10 w-64 text-sm"
              value={projectId ?? ''}
              onChange={(event) => setSelected(event.target.value)}
            >
              {available.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          ) : undefined
        }
      />
      {projectId ? (
        <BoardView key={projectId} projectId={projectId} />
      ) : (
        projects && (
          <GlassCard className="p-12 text-center text-gray-400">
            Crie um projeto para usar os quadros.
          </GlassCard>
        )
      )}
    </div>
  );
}
