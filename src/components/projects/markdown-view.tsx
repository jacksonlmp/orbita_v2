'use client';

import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { linkifyWikiLinks, resolveLink, type LinkableNote } from '@/domain/projects/links';

export function MarkdownView({
  content,
  notes,
  projectId,
  onOpenNote,
  onCreateNote,
}: {
  content: string;
  notes: LinkableNote[];
  projectId: string;
  onOpenNote: (id: string) => void;
  onCreateNote: (title: string) => void;
}) {
  const source = useMemo(
    () => linkifyWikiLinks(content, (title) => resolveLink(title, notes, projectId)?.id ?? null),
    [content, notes, projectId],
  );

  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            if (href?.startsWith('#note/')) {
              const id = href.slice('#note/'.length);
              return (
                <button type="button" className="wiki-link" onClick={() => onOpenNote(id)}>
                  {children}
                </button>
              );
            }
            if (href?.startsWith('#ghost/')) {
              const title = decodeURIComponent(href.slice('#ghost/'.length));
              return (
                <button
                  type="button"
                  className="wiki-ghost"
                  title={`Criar a nota "${title}"`}
                  onClick={() => onCreateNote(title)}
                >
                  {children}
                </button>
              );
            }
            return (
              <a href={href} target="_blank" rel="noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
