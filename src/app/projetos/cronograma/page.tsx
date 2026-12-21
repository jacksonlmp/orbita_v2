'use client';

import { GlassCard, CardHeader } from '@/components/ui/glass-card';
import { PageHeader } from '@/components/ui/page-header';
import { MilestonesPanel } from '@/components/projects/milestones-panel';
import { Timeline } from '@/components/projects/timeline';
import { useMilestones, useProjects } from '@/hooks/projects';

export default function CronogramaPage() {
  const { data: projects } = useProjects();
  const { data: milestones } = useMilestones();
  const visible = (projects ?? []).filter((project) => project.status !== 'ARCHIVED');

  return (
    <div className="space-y-4">
      <PageHeader title="Projetos" subtitle="Cronograma" />
      <GlassCard className="bg-[#0d0f17]/80 p-5">
        <CardHeader title="Linha do tempo" subtitle="Barras mostram início e prazo; losangos são marcos" />
        {projects ? (
          <div className="relative">
            <Timeline projects={visible} milestones={milestones ?? []} />
          </div>
        ) : (
          <div className="h-40 animate-pulse rounded-xl bg-white/[0.03]" />
        )}
      </GlassCard>
      <MilestonesPanel />
    </div>
  );
}
