'use client';

import clsx from 'clsx';
import { ArrowRight, Crosshair, Search, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { snippetOf } from '@/domain/projects/links';
import { Button, IconButton } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/glass-card';
import { useGraph, useNote, useProjectMutation, useProjects } from '@/hooks/projects';
import { api } from '@/lib/api';
import type { GraphNodeDTO } from '@/types/projects';
import type { GraphFocus } from './graph-canvas';

const GraphCanvas = dynamic(() => import('./graph-canvas'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-white/[0.02]" />,
});

const TYPE_LABEL: Record<GraphNodeDTO['type'], string> = {
  project: 'Projeto',
  note: 'Nota',
  card: 'Cartão',
  ghost: 'Nota ainda não criada',
};

function NodePanel({
  node,
  neighbors,
  onClose,
  onOpenNote,
  onFocus,
  onIsolate,
}: {
  node: GraphNodeDTO;
  neighbors: GraphNodeDTO[];
  onClose: () => void;
  onOpenNote: (id: string) => void;
  onFocus: (node: GraphNodeDTO) => void;
  onIsolate: (projectId: string) => void;
}) {
  const router = useRouter();
  const { data: projects } = useProjects();
  const { data: note } = useNote(node.type === 'note' ? node.refId : null);
  const project = projects?.find((item) => item.id === node.projectId);
  const create = useProjectMutation(
    (input: { projectId: string; title: string }) =>
      api<{ id: string }>('/api/projects/notes', {
        method: 'POST',
        body: { ...input, content: '', pinned: false },
      }),
    (input) => `Nota "${input.title}" criada`,
  );

  return (
    <GlassCard className="absolute right-3 top-3 z-10 flex max-h-[calc(100%-1.5rem)] w-80 flex-col gap-3 overflow-y-auto bg-[#10131c]/95 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            {TYPE_LABEL[node.type]}
          </p>
          <h3 className="mt-0.5 break-words text-lg font-semibold text-white">{node.label}</h3>
          {project && node.type !== 'project' && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: project.color }} />
              {project.name}
            </p>
          )}
        </div>
        <IconButton aria-label="Fechar painel" onClick={onClose}>
          <X size={16} />
        </IconButton>
      </div>

      {node.type === 'note' && (
        <>
          <p className="text-sm text-gray-400">
            {note ? snippetOf(note.content, 220) || 'Nota vazia' : 'Carregando…'}
          </p>
          <p className="text-xs text-gray-500">
            {note ? `${note.backlinks.length} referência(s) · ${note.outgoing.length} link(s) de saída` : ''}
          </p>
          <Button variant="primary" onClick={() => onOpenNote(node.refId)}>
            Abrir nota <ArrowRight size={15} />
          </Button>
        </>
      )}
      {node.type === 'project' && project && (
        <>
          <p className="text-sm text-gray-400">
            {project.noteCount} nota(s) · {project.doneCardCount}/{project.cardCount} cartões ·{' '}
            {Math.round(project.progress * 100)}%
          </p>
          <div className="flex gap-2">
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => router.push(`/projetos/${project.id}`)}
            >
              Abrir projeto
            </Button>
            <Button onClick={() => onIsolate(project.id)}>Isolar</Button>
          </div>
        </>
      )}
      {node.type === 'ghost' && node.projectId && (
        <>
          <p className="text-sm text-gray-400">
            Existe um link [[{node.label}]], mas a nota ainda não foi criada.
          </p>
          <Button
            variant="primary"
            disabled={create.isPending}
            onClick={() =>
              create.mutate(
                { projectId: node.projectId!, title: node.label },
                { onSuccess: (result) => onOpenNote(result.id) },
              )
            }
          >
            Criar nota
          </Button>
        </>
      )}
      {node.type === 'card' && node.projectId && (
        <Button variant="primary" onClick={() => router.push(`/projetos/${node.projectId}?tab=quadros`)}>
          Abrir quadro <ArrowRight size={15} />
        </Button>
      )}

      {neighbors.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
            Conexões · {neighbors.length}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {neighbors.slice(0, 24).map((neighbor) => (
              <button
                key={neighbor.id}
                type="button"
                onClick={() => onFocus(neighbor)}
                className="max-w-full truncate rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-xs text-gray-200 transition hover:bg-white/10"
              >
                {neighbor.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </GlassCard>
  );
}

export function GraphView({
  projectId,
  onOpenNote,
}: {
  projectId?: string;
  onOpenNote: (id: string) => void;
}) {
  const { data: projects } = useProjects();
  const [scope, setScope] = useState('');
  const [cards, setCards] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<GraphNodeDTO | null>(null);
  const [focus, setFocus] = useState<GraphFocus | null>(null);

  const activeScope = projectId ?? (scope || undefined);
  const { data } = useGraph(activeScope, cards);
  const graph = useMemo(() => data ?? { nodes: [], edges: [] }, [data]);

  const matchIds = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return new Set<string>();
    return new Set(
      graph.nodes.filter((node) => node.label.toLowerCase().includes(term)).map((node) => node.id),
    );
  }, [graph, search]);

  const neighbors = useMemo(() => {
    if (!selected) return [];
    const ids = new Set<string>();
    for (const edge of graph.edges) {
      if (edge.source === selected.id) ids.add(edge.target);
      if (edge.target === selected.id) ids.add(edge.source);
    }
    return graph.nodes.filter((node) => ids.has(node.id));
  }, [graph, selected]);

  const focusNode = (node: GraphNodeDTO) => {
    setSelected(node);
    setFocus({ id: node.id, tick: Date.now() });
  };

  const openNode = (node: GraphNodeDTO) => {
    if (node.type === 'note') onOpenNote(node.refId);
    else setSelected(node);
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const first = graph.nodes.find((node) => matchIds.has(node.id));
    if (first) focusNode(first);
  };

  const counts = useMemo(
    () => ({
      notes: graph.nodes.filter((node) => node.type === 'note').length,
      links: graph.edges.filter((edge) => edge.kind === 'link').length,
    }),
    [graph],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={submitSearch} className="relative w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            className="field h-10 pl-9 text-sm"
            placeholder="Buscar no grafo"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </form>
        {!projectId && (
          <select
            className="field h-10 w-56 text-sm"
            value={scope}
            onChange={(event) => setScope(event.target.value)}
          >
            <option value="">Todos os projetos</option>
            {projects?.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        )}
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-300">
          <input
            type="checkbox"
            className="h-4 w-4 accent-blue-500"
            checked={cards}
            onChange={(event) => setCards(event.target.checked)}
          />
          Mostrar cartões
        </label>
        <p className="ml-auto text-xs text-gray-500">
          {counts.notes} nota(s) · {counts.links} conexão(ões) · clique para ver, duplo clique para abrir
        </p>
      </div>

      <GlassCard
        className={clsx('relative h-[calc(100vh-14rem)] min-h-[480px] overflow-hidden bg-[#0d0f17]/80')}
      >
        {data && graph.nodes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-gray-300">Ainda não há nada para mostrar.</p>
            <p className="max-w-sm text-sm text-gray-500">
              Crie notas e ligue-as com <code className="rounded bg-white/10 px-1">[[Título]]</code>.
            </p>
          </div>
        ) : (
          <GraphCanvas
            data={graph}
            selectedId={selected?.id ?? null}
            matchIds={matchIds}
            focus={focus}
            onSelect={setSelected}
            onOpen={openNode}
          />
        )}
        {selected && (
          <NodePanel
            node={selected}
            neighbors={neighbors}
            onClose={() => setSelected(null)}
            onOpenNote={onOpenNote}
            onFocus={focusNode}
            onIsolate={(id) => {
              setScope(id);
              setSelected(null);
            }}
          />
        )}
        {!selected && graph.nodes.length > 0 && (
          <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 text-xs text-gray-500">
            <Crosshair size={12} /> Arraste os nós, use a roda do mouse para aproximar
          </div>
        )}
      </GlassCard>
    </div>
  );
}
