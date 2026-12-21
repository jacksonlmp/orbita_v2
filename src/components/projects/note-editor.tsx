'use client';

import { useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  Bold,
  CheckSquare,
  Code,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pin,
  PinOff,
  Quote,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Segmented } from '@/components/ui/form';
import { IconButton } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { useToast } from '@/components/ui/toast';
import { useNote, useNotes, useProjectMutation } from '@/hooks/projects';
import { api } from '@/lib/api';
import { MarkdownView } from './markdown-view';

type Mode = 'edit' | 'split' | 'preview';

interface Trigger {
  start: number;
  query: string;
}

const SAVE_DELAY = 700;

export function NoteEditor({
  noteId,
  onOpenNote,
  onDeleted,
}: {
  noteId: string;
  onOpenNote: (id: string) => void;
  onDeleted: () => void;
}) {
  const { data: note } = useNote(noteId);
  const { data: allNotes } = useNotes();
  const toast = useToast();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mode, setMode] = useState<Mode>('split');
  const [status, setStatus] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [highlight, setHighlight] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const loadedId = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ title: '', content: '' });

  const save = useProjectMutation(
    (input: { title?: string; content?: string; pinned?: boolean }) =>
      api(`/api/projects/notes/${noteId}`, { method: 'PATCH', body: input }),
    null,
  );
  const remove = useProjectMutation<void>(
    () => api(`/api/projects/notes/${noteId}`, { method: 'DELETE' }),
    'Nota excluída',
  );
  const create = useProjectMutation(
    (input: { projectId: string; title: string }) =>
      api<{ id: string }>('/api/projects/notes', {
        method: 'POST',
        body: { ...input, content: '', pinned: false },
      }),
    null,
  );

  useEffect(() => {
    if (!note || loadedId.current === note.id) return;
    loadedId.current = note.id;
    setTitle(note.title);
    setContent(note.content);
    latest.current = { title: note.title, content: note.content };
    setStatus('saved');
    setTrigger(null);
  }, [note]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = undefined;
    setStatus('saving');
    const { title: nextTitle, content: nextContent } = latest.current;
    save.mutate(
      { title: nextTitle.trim() || undefined, content: nextContent },
      {
        onSuccess: () => setStatus('saved'),
        onError: () => setStatus('dirty'),
      },
    );
  }, [save]);

  const schedule = useCallback(() => {
    setStatus('dirty');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY);
  }, [flush]);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        const { title: nextTitle, content: nextContent } = latest.current;
        if (loadedId.current) {
          void api(`/api/projects/notes/${loadedId.current}`, {
            method: 'PATCH',
            body: { title: nextTitle.trim() || undefined, content: nextContent },
          })
            .catch(() => undefined)
            .finally(() => void client.invalidateQueries({ queryKey: ['projects'] }));
        }
      }
    },
    [client],
  );

  const linkable = useMemo(
    () =>
      (allNotes ?? []).map((item) => ({
        id: item.id,
        projectId: item.projectId,
        title: item.title,
        createdAt: new Date(item.createdAt).getTime(),
      })),
    [allNotes],
  );

  const suggestions = useMemo(() => {
    if (!trigger) return [];
    const query = trigger.query.toLowerCase();
    return linkable
      .filter((item) => item.id !== noteId && item.title.toLowerCase().includes(query))
      .sort((a, b) => Number(b.projectId === note?.projectId) - Number(a.projectId === note?.projectId))
      .slice(0, 6);
  }, [trigger, linkable, noteId, note?.projectId]);

  const detectTrigger = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const match = /\[\[([^[\]\n|]*)$/.exec(before);
    setTrigger(match ? { start: caret - match[1].length, query: match[1] } : null);
    setHighlight(0);
  };

  const update = (value: string, caret: number) => {
    setContent(value);
    latest.current.content = value;
    detectTrigger(value, caret);
    schedule();
  };

  const insertAt = (before: string, after = '', placeholder = '') => {
    const element = textarea.current;
    if (!element) return;
    const { selectionStart, selectionEnd, value } = element;
    const selected = value.slice(selectionStart, selectionEnd) || placeholder;
    const next = `${value.slice(0, selectionStart)}${before}${selected}${after}${value.slice(selectionEnd)}`;
    update(next, selectionStart + before.length + selected.length);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(
        selectionStart + before.length,
        selectionStart + before.length + selected.length,
      );
    });
  };

  const prefixLines = (prefix: string) => {
    const element = textarea.current;
    if (!element) return;
    const { selectionStart, selectionEnd, value } = element;
    const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
    const block = value.slice(lineStart, selectionEnd);
    const next = `${value.slice(0, lineStart)}${block
      .split('\n')
      .map((line) => `${prefix}${line}`)
      .join('\n')}${value.slice(selectionEnd)}`;
    update(next, selectionEnd + prefix.length);
    requestAnimationFrame(() => element.focus());
  };

  const accept = (suggestionTitle: string) => {
    const element = textarea.current;
    if (!element || !trigger) return;
    const caret = element.selectionStart;
    const next = `${content.slice(0, trigger.start)}${suggestionTitle}]]${content.slice(caret)}`;
    const position = trigger.start + suggestionTitle.length + 2;
    update(next, position);
    setTrigger(null);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(position, position);
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!trigger || suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((current) => (current + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((current) => (current - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      accept(suggestions[highlight].title);
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      setTrigger(null);
    }
  };

  const createGhost = (ghostTitle: string) => {
    if (!note) return;
    create.mutate(
      { projectId: note.projectId, title: ghostTitle },
      {
        onSuccess: (result) => {
          toast.success(`Nota "${ghostTitle}" criada`);
          onOpenNote(result.id);
        },
      },
    );
  };

  if (!note) return <div className="h-full min-h-[320px] animate-pulse rounded-2xl bg-white/[0.03]" />;

  const tools = [
    { label: 'Negrito', icon: Bold, run: () => insertAt('**', '**', 'texto') },
    { label: 'Itálico', icon: Italic, run: () => insertAt('*', '*', 'texto') },
    { label: 'Título', icon: Heading2, run: () => prefixLines('## ') },
    { label: 'Lista', icon: List, run: () => prefixLines('- ') },
    { label: 'Lista numerada', icon: ListOrdered, run: () => prefixLines('1. ') },
    { label: 'Checklist', icon: CheckSquare, run: () => prefixLines('- [ ] ') },
    { label: 'Citação', icon: Quote, run: () => prefixLines('> ') },
    { label: 'Código', icon: Code, run: () => insertAt('`', '`', 'código') },
    { label: 'Link para nota', icon: Link2, run: () => insertAt('[[', ']]', '') },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex items-start gap-2">
        <input
          className="min-w-0 flex-1 bg-transparent text-2xl font-bold text-white outline-none placeholder:text-gray-600"
          value={title}
          maxLength={120}
          placeholder="Título da nota"
          onChange={(event) => {
            setTitle(event.target.value);
            latest.current.title = event.target.value;
            schedule();
          }}
        />
        <span
          className={clsx(
            'mt-2 shrink-0 text-xs',
            status === 'saved' && 'text-gray-500',
            status === 'saving' && 'text-gray-400',
            status === 'dirty' && 'text-amber-400',
          )}
        >
          {status === 'saved' ? 'Salvo' : status === 'saving' ? 'Salvando…' : 'Alterações pendentes'}
        </span>
        <IconButton
          aria-label={note.pinned ? 'Desafixar nota' : 'Fixar nota'}
          title={note.pinned ? 'Desafixar' : 'Fixar no topo'}
          onClick={() => save.mutate({ pinned: !note.pinned })}
        >
          {note.pinned ? <PinOff size={16} /> : <Pin size={16} />}
        </IconButton>
        <IconButton aria-label="Excluir nota" onClick={() => setConfirmDelete(true)}>
          <Trash2 size={16} />
        </IconButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-0.5">
          {tools.map((tool) => (
            <IconButton key={tool.label} aria-label={tool.label} title={tool.label} onClick={tool.run}>
              <tool.icon size={16} />
            </IconButton>
          ))}
        </div>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: 'edit', label: 'Editar' },
            { value: 'split', label: 'Dividido' },
            { value: 'preview', label: 'Visualizar' },
          ]}
        />
      </div>

      <div
        className={clsx(
          'grid min-h-[360px] flex-1 gap-3',
          mode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1',
        )}
      >
        {mode !== 'preview' && (
          <div className="relative min-h-[320px]">
            <textarea
              ref={textarea}
              value={content}
              spellCheck={false}
              placeholder={'Escreva em markdown. Use [[Título]] para ligar a outra nota.'}
              onKeyDown={onKeyDown}
              onChange={(event) => update(event.target.value, event.target.selectionStart)}
              onClick={(event) => detectTrigger(content, event.currentTarget.selectionStart)}
              onBlur={() => setTimeout(() => setTrigger(null), 150)}
              className="h-full min-h-[320px] w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] p-4 font-mono text-sm leading-6 text-gray-100 outline-none transition placeholder:text-gray-600 focus:border-accent/50"
            />
            {trigger && suggestions.length > 0 && (
              <ul
                role="listbox"
                className="absolute bottom-3 left-3 z-10 w-72 overflow-hidden rounded-xl border border-white/10 bg-[#141824] shadow-glass"
              >
                {suggestions.map((item, index) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={index === highlight}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        accept(item.title);
                      }}
                      className={clsx(
                        'block w-full truncate px-3 py-2 text-left text-sm',
                        index === highlight ? 'bg-accent/20 text-white' : 'text-gray-300 hover:bg-white/5',
                      )}
                    >
                      {item.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {mode !== 'edit' && (
          <div className="min-h-[320px] overflow-y-auto rounded-xl border border-white/10 bg-white/[0.02] p-4">
            {content.trim() ? (
              <MarkdownView
                content={content}
                notes={linkable}
                projectId={note.projectId}
                onOpenNote={onOpenNote}
                onCreateNote={createGhost}
              />
            ) : (
              <p className="text-sm text-gray-600">A visualização aparece aqui.</p>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Referenciada em · {note.backlinks.length}
        </p>
        {note.backlinks.length === 0 ? (
          <p className="text-sm text-gray-600">Nenhuma nota aponta para esta ainda.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {note.backlinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onOpenNote(link.id)}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-sm text-blue-300 transition hover:bg-white/10"
              >
                {link.title}
              </button>
            ))}
          </div>
        )}
      </div>

      <ConfirmDelete
        open={confirmDelete}
        title="Excluir nota"
        message={`Excluir "${note.title}"? Links para ela ficarão sem destino.`}
        pending={remove.isPending}
        onClose={() => setConfirmDelete(false)}
        onConfirm={(onError) => {
          if (timer.current) clearTimeout(timer.current);
          timer.current = undefined;
          remove.mutate(undefined, {
            onSuccess: () => {
              setConfirmDelete(false);
              onDeleted();
            },
            onError: (error) => onError(error.message),
          });
        }}
      />
    </div>
  );
}
