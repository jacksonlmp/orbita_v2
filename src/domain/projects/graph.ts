import type { GraphDTO, GraphEdgeDTO, GraphNodeDTO } from '@/types/projects';
import { extractWikiLinks, resolveLink, type LinkableNote } from './links';

export interface GraphProjectInput {
  id: string;
  name: string;
  color: string;
}

export interface GraphNoteInput extends LinkableNote {
  content: string;
}

export interface GraphCardInput {
  id: string;
  title: string;
  projectId: string;
  noteId: string | null;
}

export interface GraphOptions {
  projects: GraphProjectInput[];
  notes: GraphNoteInput[];
  cards: GraphCardInput[];
  includeCards: boolean;
  projectId?: string;
}

const GHOST_COLOR = '#6B7280';

export function buildGraph(options: GraphOptions): GraphDTO {
  const { projects, notes, cards, includeCards, projectId } = options;
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const nodes = new Map<string, GraphNodeDTO>();
  const edges = new Map<string, GraphEdgeDTO>();

  const addEdge = (source: string, target: string, kind: GraphEdgeDTO['kind']) => {
    if (source === target) return;
    const key = `${source}>${target}`;
    if (!edges.has(key) && !edges.has(`${target}>${source}`)) edges.set(key, { source, target, kind });
  };

  for (const project of projects) {
    nodes.set(`p:${project.id}`, {
      id: `p:${project.id}`,
      type: 'project',
      label: project.name,
      refId: project.id,
      projectId: project.id,
      color: project.color,
      degree: 0,
    });
  }

  for (const note of notes) {
    const owner = projectById.get(note.projectId);
    nodes.set(`n:${note.id}`, {
      id: `n:${note.id}`,
      type: 'note',
      label: note.title,
      refId: note.id,
      projectId: note.projectId,
      color: owner?.color ?? GHOST_COLOR,
      degree: 0,
    });
    if (owner) addEdge(`p:${owner.id}`, `n:${note.id}`, 'member');
  }

  for (const note of notes) {
    for (const link of extractWikiLinks(note.content)) {
      const target = resolveLink(link.title, notes, note.projectId);
      if (target) {
        addEdge(`n:${note.id}`, `n:${target.id}`, 'link');
        continue;
      }
      const ghostId = `g:${link.title.toLowerCase()}`;
      if (!nodes.has(ghostId)) {
        nodes.set(ghostId, {
          id: ghostId,
          type: 'ghost',
          label: link.title,
          refId: link.title,
          projectId: note.projectId,
          color: GHOST_COLOR,
          degree: 0,
        });
      }
      addEdge(`n:${note.id}`, ghostId, 'link');
    }
  }

  if (includeCards) {
    for (const card of cards) {
      const owner = projectById.get(card.projectId);
      if (!owner) continue;
      nodes.set(`c:${card.id}`, {
        id: `c:${card.id}`,
        type: 'card',
        label: card.title,
        refId: card.id,
        projectId: card.projectId,
        color: owner.color,
        degree: 0,
      });
      addEdge(`p:${owner.id}`, `c:${card.id}`, 'member');
      if (card.noteId && nodes.has(`n:${card.noteId}`)) addEdge(`c:${card.id}`, `n:${card.noteId}`, 'card');
    }
  }

  let keep = new Set(nodes.keys());
  if (projectId) {
    keep = new Set<string>();
    for (const node of nodes.values()) {
      if (node.projectId === projectId && node.type !== 'ghost') keep.add(node.id);
    }
    const inside = new Set(keep);
    for (const edge of edges.values()) {
      if (edge.kind === 'member') continue;
      if (inside.has(edge.source)) keep.add(edge.target);
      if (inside.has(edge.target)) keep.add(edge.source);
    }
    for (const id of [...keep]) {
      const node = nodes.get(id);
      if (node?.type === 'note' && node.projectId && node.projectId !== projectId)
        keep.add(`p:${node.projectId}`);
    }
  }

  const finalEdges = [...edges.values()].filter((edge) => keep.has(edge.source) && keep.has(edge.target));
  const degree = new Map<string, number>();
  for (const edge of finalEdges) {
    degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1);
    degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1);
  }
  const finalNodes = [...nodes.values()]
    .filter((node) => keep.has(node.id))
    .filter((node) => node.type !== 'ghost' || (degree.get(node.id) ?? 0) > 0)
    .map((node) => ({ ...node, degree: degree.get(node.id) ?? 0 }));

  return { nodes: finalNodes, edges: finalEdges };
}
