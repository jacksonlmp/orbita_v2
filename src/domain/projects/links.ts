export interface WikiLink {
  title: string;
  alias: string | null;
}

export interface LinkableNote {
  id: string;
  projectId: string;
  title: string;
  createdAt: number;
}

const WIKI_PATTERN = /\[\[([^[\]|\n]+?)(?:\|([^[\]\n]+?))?\]\]/g;

const normalize = (title: string) => title.trim().toLowerCase();

export function extractWikiLinks(markdown: string): WikiLink[] {
  const seen = new Set<string>();
  const links: WikiLink[] = [];
  for (const match of markdown.matchAll(WIKI_PATTERN)) {
    const title = match[1].trim();
    if (!title) continue;
    const key = normalize(title);
    if (seen.has(key)) continue;
    seen.add(key);
    links.push({ title, alias: match[2]?.trim() || null });
  }
  return links;
}

export function resolveLink(title: string, notes: LinkableNote[], projectId: string): LinkableNote | null {
  const key = normalize(title);
  const matches = notes
    .filter((note) => normalize(note.title) === key)
    .sort((a, b) => a.createdAt - b.createdAt);
  return matches.find((note) => note.projectId === projectId) ?? matches[0] ?? null;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function renameLinks(markdown: string, oldTitle: string, newTitle: string): string {
  const pattern = new RegExp(`\\[\\[\\s*${escapeRegExp(oldTitle.trim())}\\s*(\\|[^[\\]\\n]*)?\\]\\]`, 'gi');
  return markdown.replace(pattern, (_match, alias: string | undefined) => `[[${newTitle}${alias ?? ''}]]`);
}

export function linkifyWikiLinks(markdown: string, resolve: (title: string) => string | null): string {
  return markdown.replace(WIKI_PATTERN, (_match, title: string, alias: string | undefined) => {
    const clean = title.trim();
    const label = (alias ?? clean).trim().replace(/[[\]]/g, '');
    const id = resolve(clean);
    return id ? `[${label}](#note/${id})` : `[${label}](#ghost/${encodeURIComponent(clean)})`;
  });
}

export function snippetOf(markdown: string, max = 90): string {
  const text = markdown
    .replace(
      /\[\[([^[\]|\n]+?)(?:\|([^[\]\n]+?))?\]\]/g,
      (_m, title: string, alias?: string) => alias ?? title,
    )
    .replace(/[#>*_`~-]|\[[ xX]\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}
