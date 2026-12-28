'use client';

import clsx from 'clsx';
import { CalendarDays, Check, ChevronLeft, ChevronRight, FileText, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ui/confirm-delete';
import { Field, FormError } from '@/components/ui/form';
import { GlassCard } from '@/components/ui/glass-card';
import { Modal } from '@/components/ui/modal';
import { priorityColor } from '@/components/todos/priority';
import { Countdown } from '@/components/ui/countdown';
import { TagChip } from '@/components/todos/tag-chip';
import { useBoard, useBoards, useMoveCard, useProjectMutation } from '@/hooks/projects';
import { api } from '@/lib/api';
import { formatDayMonth } from '@/lib/dates';
import type { BoardCardDTO, BoardColumnDTO } from '@/types/projects';
import { CardModal } from './card-modal';

interface DropTarget {
  columnId: string;
  index: number;
}

function CardTile({
  card,
  isDone,
  onOpen,
  onDragStart,
  dragging,
}: {
  card: BoardCardDTO;
  isDone: boolean;
  onOpen: () => void;
  onDragStart: (event: React.DragEvent) => void;
  dragging: boolean;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      onDragStart={onDragStart}
      onClick={onOpen}
      onKeyDown={(event) => event.key === 'Enter' && onOpen()}
      className={clsx(
        'cursor-pointer rounded-xl border border-l-[3px] border-white/10 bg-white/[0.05] p-3 shadow-glass transition hover:bg-white/[0.08]',
        dragging && 'opacity-40',
      )}
      style={{ borderLeftColor: priorityColor(card.priority) }}
    >
      <p className={clsx('text-sm', isDone ? 'text-gray-500 line-through' : 'text-gray-100')}>{card.title}</p>
      {(card.tags.length > 0 || card.dueDate || card.noteTitle) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {card.tags.map((tag) => (
            <TagChip key={tag.id} tag={tag} />
          ))}
          {card.dueDate && (
            <span
              className={clsx(
                'inline-flex items-center gap-1 text-xs',
                card.overdue ? 'text-red-400' : 'text-gray-400',
              )}
            >
              <CalendarDays size={12} /> {formatDayMonth(card.dueDate)}
            </span>
          )}
          {card.dueDate && !isDone && <Countdown date={card.dueDate} />}
          {card.noteTitle && (
            <span className="inline-flex max-w-[140px] items-center gap-1 truncate text-xs text-blue-300">
              <FileText size={12} /> {card.noteTitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function AddCard({ columnId, onClose }: { columnId: string; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const create = useProjectMutation(
    (value: string) => api('/api/projects/cards', { method: 'POST', body: { columnId, title: value } }),
    'Cartão adicionado',
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) create.mutate(title, { onSuccess: onClose });
      }}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="rounded-xl border border-white/10 bg-white/[0.04] p-2"
    >
      <input
        ref={input}
        className="w-full bg-transparent px-1 py-1.5 text-sm text-gray-100 outline-none placeholder:text-gray-500"
        placeholder="Título do cartão"
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" className="h-8 px-3" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="primary"
          className="h-8 px-3"
          disabled={create.isPending || !title.trim()}
        >
          Adicionar
        </Button>
      </div>
    </form>
  );
}

function ColumnHeader({ column, index, total }: { column: BoardColumnDTO; index: number; total: number }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(column.name);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setName(column.name), [column.name]);

  const update = useProjectMutation(
    (input: { name?: string; isDone?: boolean }) =>
      api(`/api/projects/columns/${column.id}`, { method: 'PATCH', body: input }),
    null,
  );
  const move = useProjectMutation(
    (to: number) =>
      api('/api/projects/columns/move', { method: 'PUT', body: { columnId: column.id, index: to } }),
    null,
  );
  const remove = useProjectMutation<void>(
    () => api(`/api/projects/columns/${column.id}`, { method: 'DELETE' }),
    'Coluna excluída',
  );

  const commit = () => {
    setEditing(false);
    if (name.trim() && name.trim() !== column.name) update.mutate({ name: name.trim() });
    else setName(column.name);
  };

  return (
    <div className="group mb-3 flex items-center gap-1 px-1">
      {editing ? (
        <input
          autoFocus
          className="min-w-0 flex-1 rounded-lg border border-accent/50 bg-white/5 px-2 py-1 text-sm text-white outline-none"
          value={name}
          maxLength={40}
          onChange={(event) => setName(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit();
            if (event.key === 'Escape') {
              setName(column.name);
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          onDoubleClick={() => setEditing(true)}
          title="Duplo clique para renomear"
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <h3 className="truncate text-sm font-semibold text-gray-200">{column.name}</h3>
          <span className="text-sm font-normal text-gray-500">{column.cards.length}</span>
          {column.isDone && (
            <Check size={14} className="shrink-0 text-ok" aria-label="Coluna de concluídos" />
          )}
        </button>
      )}
      <div className="hidden items-center group-focus-within:flex group-hover:flex">
        <IconButton
          aria-label={column.isDone ? 'Deixar de contar como concluída' : 'Contar cartões como concluídos'}
          title={
            column.isDone
              ? 'Coluna de concluídos (clique para desmarcar)'
              : 'Marcar como coluna de concluídos'
          }
          onClick={() => update.mutate({ isDone: !column.isDone })}
          className={clsx(column.isDone && 'text-ok')}
        >
          <Check size={14} />
        </IconButton>
        <IconButton
          aria-label="Mover para a esquerda"
          disabled={index === 0}
          onClick={() => move.mutate(index - 1)}
        >
          <ChevronLeft size={14} />
        </IconButton>
        <IconButton
          aria-label="Mover para a direita"
          disabled={index === total - 1}
          onClick={() => move.mutate(index + 1)}
        >
          <ChevronRight size={14} />
        </IconButton>
        <IconButton aria-label="Excluir coluna" disabled={total <= 1} onClick={() => setConfirm(true)}>
          <Trash2 size={14} />
        </IconButton>
      </div>
      <ConfirmDelete
        open={confirm}
        title="Excluir coluna"
        message={`Excluir a coluna "${column.name}" e seus ${column.cards.length} cartão(ões)?`}
        pending={remove.isPending}
        onClose={() => setConfirm(false)}
        onConfirm={(onError) =>
          remove.mutate(undefined, {
            onSuccess: () => setConfirm(false),
            onError: (err) => onError(err.message),
          })
        }
      />
    </div>
  );
}

export function BoardView({ projectId }: { projectId: string }) {
  const { data: boards } = useBoards(projectId);
  const [boardId, setBoardId] = useState<string | null>(null);
  const activeId =
    boardId && boards?.some((item) => item.id === boardId) ? boardId : (boards?.[0]?.id ?? null);
  const { data: board } = useBoard(activeId);
  const move = useMoveCard(activeId ?? '');
  const [addingIn, setAddingIn] = useState<string | null>(null);
  const [openCardId, setOpenCardId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<DropTarget | null>(null);
  const [newBoard, setNewBoard] = useState(false);
  const [boardName, setBoardName] = useState('');
  const [boardError, setBoardError] = useState<string | null>(null);
  const [newColumn, setNewColumn] = useState(false);
  const [columnName, setColumnName] = useState('');
  const [confirmBoard, setConfirmBoard] = useState(false);

  const createBoard = useProjectMutation(
    (name: string) =>
      api<{ id: string }>('/api/projects/boards', { method: 'POST', body: { projectId, name } }),
    'Quadro criado',
  );
  const removeBoard = useProjectMutation(
    (id: string) => api(`/api/projects/boards/${id}`, { method: 'DELETE' }),
    'Quadro excluído',
  );
  const createColumn = useProjectMutation(
    (name: string) => api('/api/projects/columns', { method: 'POST', body: { boardId: activeId, name } }),
    'Coluna criada',
  );

  const openCard =
    board?.columns.flatMap((column) => column.cards).find((card) => card.id === openCardId) ?? null;

  const hoverCard = (columnId: string, index: number, event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    setTarget({ columnId, index: event.clientY > rect.top + rect.height / 2 ? index + 1 : index });
  };

  const endDrag = () => {
    setDragId(null);
    setTarget(null);
  };

  const drop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const cardId = event.dataTransfer.getData('text/plain') || dragId;
    if (cardId && target) {
      const column = board?.columns.find((item) => item.id === target.columnId);
      const currentIndex = column?.cards.findIndex((card) => card.id === cardId) ?? -1;
      const adjusted = currentIndex !== -1 && currentIndex < target.index ? target.index - 1 : target.index;
      move.mutate({ cardId, columnId: target.columnId, index: adjusted });
    }
    endDrag();
  };

  if (!boards) return <GlassCard className="h-64 animate-pulse" />;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {boards.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setBoardId(item.id)}
            className={clsx(
              'rounded-xl border px-3.5 py-1.5 text-sm font-medium transition',
              item.id === activeId
                ? 'border-accent/40 bg-accent/15 text-white'
                : 'border-white/10 text-gray-400 hover:bg-white/5',
            )}
          >
            {item.name} <span className="ml-1 text-xs text-gray-500">{item.cardCount}</span>
          </button>
        ))}
        <Button
          className="h-9"
          onClick={() => {
            setBoardName('');
            setBoardError(null);
            setNewBoard(true);
          }}
        >
          <Plus size={15} /> Novo quadro
        </Button>
        {activeId && (
          <IconButton aria-label="Excluir quadro" className="ml-auto" onClick={() => setConfirmBoard(true)}>
            <Trash2 size={16} />
          </IconButton>
        )}
      </div>

      {boards.length === 0 && (
        <GlassCard className="p-10 text-center text-gray-400">Este projeto ainda não tem quadros.</GlassCard>
      )}

      {board && (
        <div className="flex items-start gap-4 overflow-x-auto pb-3" onDragEnd={endDrag}>
          {board.columns.map((column, columnIndex) => (
            <section
              key={column.id}
              onDragOver={(event) => {
                event.preventDefault();
                setTarget({ columnId: column.id, index: column.cards.length });
              }}
              onDrop={drop}
              className={clsx(
                'w-[290px] shrink-0 rounded-2xl p-2 transition',
                target?.columnId === column.id && dragId && 'bg-accent/10 ring-1 ring-accent/40',
              )}
            >
              <ColumnHeader column={column} index={columnIndex} total={board.columns.length} />
              <div className="space-y-2.5">
                {column.cards.map((card, index) => (
                  <div key={card.id} onDragOver={(event) => hoverCard(column.id, index, event)} onDrop={drop}>
                    {target?.columnId === column.id &&
                      target.index === index &&
                      dragId &&
                      dragId !== card.id && <div className="mb-2.5 h-1 rounded-full bg-accent" />}
                    <CardTile
                      card={card}
                      isDone={column.isDone}
                      dragging={dragId === card.id}
                      onOpen={() => setOpenCardId(card.id)}
                      onDragStart={(event) => {
                        event.dataTransfer.setData('text/plain', card.id);
                        event.dataTransfer.effectAllowed = 'move';
                        setDragId(card.id);
                      }}
                    />
                  </div>
                ))}
                {target?.columnId === column.id && target.index >= column.cards.length && dragId && (
                  <div className="h-1 rounded-full bg-accent" />
                )}
              </div>
              <div className="mt-3">
                {addingIn === column.id ? (
                  <AddCard columnId={column.id} onClose={() => setAddingIn(null)} />
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingIn(column.id)}
                    className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm text-gray-400 transition hover:text-white"
                  >
                    <Plus size={16} className="text-accent" /> Adicionar cartão
                  </button>
                )}
              </div>
            </section>
          ))}
          <div className="w-[260px] shrink-0">
            {newColumn ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (columnName.trim()) {
                    createColumn.mutate(columnName, {
                      onSuccess: () => {
                        setNewColumn(false);
                        setColumnName('');
                      },
                    });
                  }
                }}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-2"
              >
                <input
                  autoFocus
                  className="field h-10 text-sm"
                  placeholder="Nome da coluna"
                  maxLength={40}
                  value={columnName}
                  onChange={(event) => setColumnName(event.target.value)}
                  onKeyDown={(event) => event.key === 'Escape' && setNewColumn(false)}
                />
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setNewColumn(true)}
                className="flex h-10 w-full items-center gap-2 rounded-2xl border border-dashed border-white/15 px-3 text-sm text-gray-400 transition hover:border-white/30 hover:text-white"
              >
                <Plus size={16} /> Adicionar coluna
              </button>
            )}
          </div>
        </div>
      )}

      <CardModal
        card={openCard}
        projectId={projectId}
        columns={board?.columns ?? []}
        onClose={() => setOpenCardId(null)}
      />

      <Modal open={newBoard} onClose={() => setNewBoard(false)} title="Novo quadro">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setBoardError(null);
            createBoard.mutate(boardName, {
              onSuccess: (result) => {
                setBoardId(result.id);
                setNewBoard(false);
              },
              onError: (err) => setBoardError(err.message),
            });
          }}
        >
          <Field label="Nome do quadro">
            <input
              className="field"
              autoFocus
              required
              maxLength={60}
              value={boardName}
              onChange={(event) => setBoardName(event.target.value)}
            />
          </Field>
          <FormError message={boardError} />
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setNewBoard(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={createBoard.isPending || !boardName.trim()}>
              Criar quadro
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDelete
        open={confirmBoard}
        title="Excluir quadro"
        message="Excluir este quadro com todas as colunas e cartões?"
        pending={removeBoard.isPending}
        onClose={() => setConfirmBoard(false)}
        onConfirm={(onError) =>
          activeId &&
          removeBoard.mutate(activeId, {
            onSuccess: () => {
              setConfirmBoard(false);
              setBoardId(null);
            },
            onError: (err) => onError(err.message),
          })
        }
      />
    </div>
  );
}
