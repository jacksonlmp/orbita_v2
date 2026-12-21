import { describe, expect, it } from 'vitest';
import { buildGraph } from './graph';

const projects = [
  { id: 'p1', name: 'Um', color: '#111111' },
  { id: 'p2', name: 'Dois', color: '#222222' },
];

const notes = [
  { id: 'a', projectId: 'p1', title: 'A', content: 'vai para [[B]] e [[Fantasma]]', createdAt: 1 },
  { id: 'b', projectId: 'p1', title: 'B', content: 'volta para [[A]]', createdAt: 2 },
  { id: 'c', projectId: 'p2', title: 'C', content: 'cita [[A]]', createdAt: 3 },
  { id: 'd', projectId: 'p2', title: 'D', content: '', createdAt: 4 },
];

describe('buildGraph', () => {
  it('links notes to their project hub and to each other without duplicates', () => {
    const graph = buildGraph({ projects, notes, cards: [], includeCards: false });
    const link = graph.edges.filter((edge) => edge.kind === 'link');
    expect(link).toHaveLength(3);
    expect(graph.edges.filter((edge) => edge.kind === 'member')).toHaveLength(4);
    expect(graph.nodes.find((node) => node.id === 'g:fantasma')?.type).toBe('ghost');
    expect(graph.nodes.find((node) => node.id === 'n:a')?.degree).toBe(4);
  });

  it('adds cards only when requested', () => {
    const cards = [{ id: 'k', title: 'Cartão', projectId: 'p1', noteId: 'a' }];
    expect(
      buildGraph({ projects, notes, cards, includeCards: false }).nodes.some((n) => n.type === 'card'),
    ).toBe(false);
    const graph = buildGraph({ projects, notes, cards, includeCards: true });
    expect(graph.nodes.some((node) => node.id === 'c:k')).toBe(true);
    expect(graph.edges.some((edge) => edge.kind === 'card')).toBe(true);
  });

  it('scopes to a project including directly linked notes from other projects', () => {
    const graph = buildGraph({ projects, notes, cards: [], includeCards: false, projectId: 'p1' });
    const ids = graph.nodes.map((node) => node.id);
    expect(ids).toContain('n:a');
    expect(ids).toContain('n:c');
    expect(ids).toContain('p:p2');
    expect(ids).not.toContain('n:d');
  });

  it('drops ghosts that nobody links to', () => {
    const graph = buildGraph({
      projects,
      notes: [{ id: 'z', projectId: 'p1', title: 'Z', content: '', createdAt: 1 }],
      cards: [],
      includeCards: false,
    });
    expect(graph.nodes.some((node) => node.type === 'ghost')).toBe(false);
  });
});
