'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { addDays } from '@/domain/todos/schedule';
import { daysBetween } from '@/domain/projects/progress';
import { formatDateBR, monthShort, todayISO } from '@/lib/dates';
import type { MilestoneDTO, ProjectDTO } from '@/types/projects';

const MIN_SPAN_DAYS = 60;
const PX_PER_DAY = 7;

function monthStarts(from: string, to: string): string[] {
  const result: string[] = [];
  let [year, month] = from.split('-').map(Number);
  const limit = to.slice(0, 7);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    if (key > limit) break;
    result.push(`${key}-01`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return result;
}

export function Timeline({ projects, milestones }: { projects: ProjectDTO[]; milestones: MilestoneDTO[] }) {
  const today = todayISO();

  const layout = useMemo(() => {
    const dates = [today];
    for (const project of projects) {
      if (project.startDate) dates.push(project.startDate);
      if (project.dueDate) dates.push(project.dueDate);
    }
    for (const milestone of milestones) dates.push(milestone.date);
    dates.sort();
    let start = addDays(dates[0], -10);
    let end = addDays(dates[dates.length - 1], 20);
    const span = daysBetween(start, end);
    if (span < MIN_SPAN_DAYS) end = addDays(start, MIN_SPAN_DAYS);
    start = start.slice(0, 7) + '-01';
    const total = daysBetween(start, end);
    return { start, end, total, width: Math.max(900, total * PX_PER_DAY) };
  }, [projects, milestones, today]);

  const pct = (date: string) => (daysBetween(layout.start, date) / layout.total) * 100;
  const months = monthStarts(layout.start, layout.end);

  if (projects.length === 0) {
    return <p className="py-10 text-center text-sm text-gray-500">Nenhum projeto para exibir.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: layout.width + 200 }}>
        <div className="flex">
          <div className="sticky left-0 z-10 w-[200px] shrink-0 bg-[#0d0f17]" />
          <div className="relative h-8 flex-1 border-b border-white/10">
            {months.map((month) => (
              <span
                key={month}
                className="absolute top-1 border-l border-white/10 pl-2 text-xs text-gray-500"
                style={{ left: `${Math.max(pct(month), 0)}%` }}
              >
                {monthShort(month.slice(0, 7))}
                {month.slice(5, 7) === '01' && ` ${month.slice(0, 4)}`}
              </span>
            ))}
          </div>
        </div>

        {projects.map((project) => {
          const own = milestones.filter((milestone) => milestone.projectId === project.id);
          const ownDates = own.map((milestone) => milestone.date).sort();
          const from = project.startDate ?? ownDates[0] ?? project.dueDate;
          const to = project.dueDate ?? ownDates[ownDates.length - 1] ?? from;
          const left = from ? pct(from) : 0;
          const width = from && to ? Math.max(pct(to) - left, 0.8) : 0;
          return (
            <div key={project.id} className="flex border-b border-white/5">
              <Link
                href={`/projetos/${project.id}`}
                className="sticky left-0 z-10 flex w-[200px] shrink-0 items-center gap-2.5 bg-[#0d0f17] pr-3 text-sm text-gray-200 hover:text-white"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                <span className="truncate">{project.name}</span>
              </Link>
              <div className="relative h-14 flex-1">
                {months.map((month) => (
                  <span
                    key={month}
                    className="absolute inset-y-0 border-l border-white/[0.06]"
                    style={{ left: `${Math.max(pct(month), 0)}%` }}
                  />
                ))}
                {from ? (
                  <div
                    className="absolute top-1/2 h-4 -translate-y-1/2 overflow-hidden rounded-full"
                    style={{ left: `${left}%`, width: `${width}%`, backgroundColor: `${project.color}40` }}
                    title={`${formatDateBR(from)}${to && to !== from ? ` → ${formatDateBR(to)}` : ''} · ${Math.round(project.progress * 100)}%`}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${project.progress * 100}%`, backgroundColor: project.color }}
                    />
                  </div>
                ) : (
                  <p className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-600">
                    Sem datas definidas
                  </p>
                )}
                {own.map((milestone) => {
                  const late = !milestone.done && milestone.date < today;
                  const color = milestone.done ? '#22C55E' : late ? '#EF4444' : '#F8FAFC';
                  return (
                    <span
                      key={milestone.id}
                      title={`${milestone.title} · ${formatDateBR(milestone.date)}`}
                      className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-black/40"
                      style={{ left: `${pct(milestone.date)}%`, backgroundColor: color }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="pointer-events-none flex">
          <div className="w-[200px] shrink-0" />
          <div className="relative h-0 flex-1">
            <span
              className="absolute bottom-0 w-px bg-red-400/70"
              style={{ left: `${pct(today)}%`, height: `${projects.length * 56 + 32}px` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
