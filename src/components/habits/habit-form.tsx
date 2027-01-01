'use client';

import clsx from 'clsx';
import { useState } from 'react';
import { CARD_COLORS } from '@/components/cards/brands';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/form';
import { Modal } from '@/components/ui/modal';
import { WEEKDAY_SHORT } from '@/domain/habits/days';
import { useHabitMutation } from '@/hooks/habits';
import { api } from '@/lib/api';
import { todayISO } from '@/lib/dates';
import type { HabitDTO, HabitMoment } from '@/types/habits';
import { MOMENT_LABELS } from './labels';

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];

const chip = (active: boolean) =>
  clsx(
    'h-11 rounded-lg border px-3 text-sm font-medium transition',
    active
      ? 'border-accent/60 bg-accent/15 text-white'
      : 'border-white/10 bg-white/5 text-gray-400 hover:text-gray-100',
  );

export function HabitForm({ habit, onClose }: { habit: HabitDTO | null; onClose: () => void }) {
  const [name, setName] = useState(habit?.name ?? '');
  const [weekly, setWeekly] = useState(Boolean(habit?.timesPerWeek));
  const [times, setTimes] = useState(String(habit?.timesPerWeek ?? 3));
  const [weekdays, setWeekdays] = useState<number[]>(habit?.weekdays ?? ALL_DAYS);
  const [moment, setMoment] = useState<HabitMoment>(habit?.moment ?? 'ANY');
  const [color, setColor] = useState(habit?.color ?? CARD_COLORS[1]);
  const [startDate, setStartDate] = useState(habit?.startDate ?? todayISO());
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useHabitMutation(
    (body: Record<string, unknown>) =>
      habit
        ? api(`/api/habits/${habit.id}`, { method: 'PATCH', body })
        : api('/api/habits', { method: 'POST', body }),
    habit ? 'Hábito atualizado' : 'Hábito criado',
  );
  const remove = useHabitMutation(
    () => api(`/api/habits/${habit!.id}`, { method: 'DELETE' }),
    'Hábito excluído',
  );
  const onError = (err: Error) => setError(err.message);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      {
        name,
        weekdays: weekly ? ALL_DAYS : weekdays,
        timesPerWeek: weekly ? Number(times) : null,
        moment,
        color,
        startDate,
      },
      { onSuccess: onClose, onError },
    );
  };

  return (
    <Modal open onClose={onClose} title={habit ? 'Editar hábito' : 'Novo hábito'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome">
          <input
            className="field"
            placeholder="Ex.: Beber água"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
            autoFocus
          />
        </Field>
        <div>
          <span className="label">Frequência</span>
          <div className="mb-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={!weekly}
              onClick={() => setWeekly(false)}
              className={chip(!weekly)}
            >
              Dias específicos
            </button>
            <button
              type="button"
              aria-pressed={weekly}
              onClick={() => setWeekly(true)}
              className={chip(weekly)}
            >
              Vezes por semana
            </button>
          </div>
          {weekly ? (
            <input
              type="number"
              min={1}
              max={7}
              aria-label="Vezes por semana"
              className="field"
              value={times}
              onChange={(e) => setTimes(e.target.value)}
              required
            />
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {ALL_DAYS.map((day) => {
                const active = weekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setWeekdays(active ? weekdays.filter((other) => other !== day) : [...weekdays, day])
                    }
                    className={clsx(chip(active), '!px-0 !text-xs')}
                  >
                    {WEEKDAY_SHORT[day]}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Período">
            <select
              className="field"
              value={moment}
              onChange={(e) => setMoment(e.target.value as HabitMoment)}
            >
              {(Object.keys(MOMENT_LABELS) as HabitMoment[]).map((option) => (
                <option key={option} value={option}>
                  {MOMENT_LABELS[option]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Começa em">
            <input
              type="date"
              className="field"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </Field>
        </div>
        <div>
          <span className="label">Cor</span>
          <div className="flex flex-wrap gap-2">
            {CARD_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={`Cor ${option}`}
                aria-pressed={color === option}
                onClick={() => setColor(option)}
                className="h-7 w-7 rounded-full border-2 transition"
                style={{ backgroundColor: option, borderColor: color === option ? '#fff' : 'transparent' }}
              />
            ))}
          </div>
        </div>
        <FormError message={error} />
        <div className="flex flex-wrap justify-between gap-2 pt-1">
          {habit ? (
            <Button
              type="button"
              variant="danger"
              disabled={remove.isPending}
              onClick={() =>
                confirming ? remove.mutate(undefined, { onSuccess: onClose, onError }) : setConfirming(true)
              }
            >
              {confirming ? 'Confirmar exclusão' : 'Excluir'}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={save.isPending}>
              Salvar
            </Button>
          </div>
        </div>
        {confirming && (
          <p className="text-xs text-amber-300">O histórico deste hábito também será apagado.</p>
        )}
      </form>
    </Modal>
  );
}
