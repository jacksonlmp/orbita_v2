'use client';

import clsx from 'clsx';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { WEEKDAY_INITIALS, WEEKDAY_NAMES, presetDays, repeatPreset } from '@/domain/todos/schedule';
import { useTags } from '@/hooks/todos';
import { PRIORITIES } from './priority';
import { TagChip } from './tag-chip';
import { TagManager } from './tag-manager';

export function PriorityPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="inline-flex gap-1">
      {PRIORITIES.map((item) => (
        <button
          key={item.value}
          type="button"
          title={item.name}
          onClick={() => onChange(item.value)}
          className={clsx(
            'flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition',
            value === item.value ? 'bg-white/10' : 'border-white/10 text-gray-400 hover:bg-white/5',
          )}
          style={value === item.value ? { borderColor: `${item.color}99`, color: item.color } : undefined}
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function TagPicker({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const { data: tags } = useTags();
  const [managing, setManaging] = useState(false);

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags?.map((tag) => (
        <TagChip key={tag.id} tag={tag} active={value.includes(tag.id)} onClick={() => toggle(tag.id)} />
      ))}
      <button
        type="button"
        onClick={() => setManaging(true)}
        aria-label="Gerenciar etiquetas"
        title="Gerenciar etiquetas"
        className="flex h-6 w-6 items-center justify-center rounded-md border border-dashed border-white/20 text-gray-400 transition hover:border-white/40 hover:text-white"
      >
        <Plus size={13} />
      </button>
      <TagManager open={managing} onClose={() => setManaging(false)} />
    </div>
  );
}

const SELECT_OPTIONS = [
  { value: 'NONE', label: 'Não repete' },
  { value: 'DAILY', label: 'Todos os dias' },
  { value: 'WEEKDAYS', label: 'Dias úteis (segunda a sexta)' },
  { value: 'WEEKENDS', label: 'Somente finais de semana' },
  ...[1, 2, 3, 4, 5, 6, 0].map((day) => ({
    value: `W${day}`,
    label: `${day === 0 || day === 6 ? 'Todo' : 'Toda'} ${WEEKDAY_NAMES[day]}`,
  })),
  { value: 'CUSTOM', label: 'Personalizado (escolher dias)' },
];

export function RepeatPicker({ value, onChange }: { value: number[]; onChange: (value: number[]) => void }) {
  const [custom, setCustom] = useState(false);
  const preset = repeatPreset(value);
  const selected = custom ? 'CUSTOM' : preset === 'SINGLE' ? `W${value[0]}` : preset;

  const change = (next: string) => {
    if (next === 'CUSTOM') {
      setCustom(true);
      if (value.length === 0) onChange([1, 3, 5]);
      return;
    }
    setCustom(false);
    if (next === 'NONE' || next === 'DAILY' || next === 'WEEKDAYS' || next === 'WEEKENDS') {
      onChange(presetDays(next));
    } else {
      onChange([Number(next.slice(1))]);
    }
  };

  const toggleDay = (day: number) => {
    const next = value.includes(day) ? value.filter((item) => item !== day) : [...value, day];
    onChange(next.sort((a, b) => a - b));
  };

  return (
    <div className="space-y-2">
      <select className="field" value={selected} onChange={(event) => change(event.target.value)}>
        {SELECT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value} className="bg-[#10131c]">
            {option.label}
          </option>
        ))}
      </select>
      {selected === 'CUSTOM' && (
        <div className="flex gap-1.5">
          {WEEKDAY_INITIALS.map((initial, day) => (
            <button
              key={day}
              type="button"
              title={WEEKDAY_NAMES[day]}
              onClick={() => toggleDay(day)}
              className={clsx(
                'h-9 w-9 rounded-full border text-sm font-semibold transition',
                value.includes(day)
                  ? 'border-accent bg-accent/25 text-white'
                  : 'border-white/10 text-gray-400 hover:bg-white/5',
              )}
            >
              {initial}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
