import { describe, expect, it } from 'vitest';
import { extractWikiLinks, linkifyWikiLinks, renameLinks, resolveLink, snippetOf } from './links';

const notes = [
  { id: 'a', projectId: 'p1', title: 'Ideias', createdAt: 2 },
  { id: 'b', projectId: 'p2', title: 'Ideias', createdAt: 1 },
  { id: 'c', projectId: 'p2', title: 'Plano', createdAt: 3 },
];

describe('wiki links', () => {
  it('extracts unique links with aliases', () => {
    const links = extractWikiLinks('Veja [[Ideias]] e [[plano|o plano]] e [[ideias]] de novo');
    expect(links).toEqual([
      { title: 'Ideias', alias: null },
      { title: 'plano', alias: 'o plano' },
    ]);
  });

  it('ignores empty and multiline links', () => {
    expect(extractWikiLinks('[[ ]] [[a\nb]]')).toEqual([]);
  });

  it('prefers a note from the same project when resolving', () => {
    expect(resolveLink('ideias', notes, 'p1')?.id).toBe('a');
    expect(resolveLink('ideias', notes, 'p3')?.id).toBe('b');
    expect(resolveLink('Plano', notes, 'p1')?.id).toBe('c');
    expect(resolveLink('Nada', notes, 'p1')).toBeNull();
  });

  it('rewrites links when a note is renamed keeping aliases', () => {
    expect(renameLinks('[[Ideias]] e [[ideias|x]] e [[Outra]]', 'Ideias', 'Brain')).toBe(
      '[[Brain]] e [[Brain|x]] e [[Outra]]',
    );
  });

  it('escapes regex characters while renaming', () => {
    expect(renameLinks('[[a+b (1)]]', 'a+b (1)', 'novo')).toBe('[[novo]]');
  });

  it('turns wiki links into internal markdown links', () => {
    const output = linkifyWikiLinks('[[Ideias]] [[Nova ideia|alias]]', (title) =>
      title === 'Ideias' ? 'a' : null,
    );
    expect(output).toBe('[Ideias](#note/a) [alias](#ghost/Nova%20ideia)');
  });

  it('builds a short snippet without markdown noise', () => {
    expect(snippetOf('# Título\n\n- item [[Ideias]]')).toBe('Título item Ideias');
    expect(snippetOf('x'.repeat(200)).length).toBeLessThanOrEqual(91);
  });
});
