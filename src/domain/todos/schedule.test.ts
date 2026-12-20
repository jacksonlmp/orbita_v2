import { describe, expect, it } from 'vitest';
import {
  addDays,
  currentStreak,
  describeRepeat,
  eachDay,
  occursOn,
  parseRepeatDays,
  repeatPreset,
  serializeRepeatDays,
  weekdayOf,
} from './schedule';

describe('datas', () => {
  it('soma dias atravessando mês e ano', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('descobre o dia da semana', () => {
    expect(weekdayOf('2026-12-20')).toBe(0);
    expect(weekdayOf('2026-12-21')).toBe(1);
  });

  it('lista os dias do intervalo', () => {
    expect(eachDay('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });
});

describe('repetição', () => {
  it('serializa e lê os dias', () => {
    expect(serializeRepeatDays([5, 1, 1, 3])).toBe('1,3,5');
    expect(serializeRepeatDays([])).toBeNull();
    expect(parseRepeatDays('1,3,9,x')).toEqual([1, 3]);
    expect(parseRepeatDays(null)).toEqual([]);
  });

  it('identifica os presets', () => {
    expect(repeatPreset([])).toBe('NONE');
    expect(repeatPreset([0, 1, 2, 3, 4, 5, 6])).toBe('DAILY');
    expect(repeatPreset([1, 2, 3, 4, 5])).toBe('WEEKDAYS');
    expect(repeatPreset([0, 6])).toBe('WEEKENDS');
    expect(repeatPreset([3])).toBe('SINGLE');
    expect(repeatPreset([1, 3, 5])).toBe('CUSTOM');
  });

  it('descreve a repetição em português', () => {
    expect(describeRepeat([3])).toBe('Toda quarta-feira');
    expect(describeRepeat([6])).toBe('Todo sábado');
    expect(describeRepeat([1, 3, 5])).toBe('segunda, quarta e sexta');
    expect(describeRepeat([1, 2, 3, 4, 5])).toBe('Dias úteis (seg a sex)');
  });
});

describe('occursOn', () => {
  it('tarefa simples só ocorre na própria data', () => {
    expect(occursOn({ date: '2026-12-21', repeatDays: [] }, '2026-12-21')).toBe(true);
    expect(occursOn({ date: '2026-12-21', repeatDays: [] }, '2026-12-22')).toBe(false);
  });

  it('tarefa recorrente ocorre nos dias marcados a partir da data inicial', () => {
    const task = { date: '2026-12-21', repeatDays: [1, 3] };
    expect(occursOn(task, '2026-12-21')).toBe(true);
    expect(occursOn(task, '2026-12-23')).toBe(true);
    expect(occursOn(task, '2026-12-22')).toBe(false);
    expect(occursOn(task, '2026-12-14')).toBe(false);
  });
});

describe('currentStreak', () => {
  it('conta dias seguidos terminando hoje', () => {
    expect(currentStreak(new Set(['2026-12-18', '2026-12-19', '2026-12-20']), '2026-12-20')).toBe(3);
  });

  it('mantém a sequência se hoje ainda não tem conclusão', () => {
    expect(currentStreak(new Set(['2026-12-18', '2026-12-19']), '2026-12-20')).toBe(2);
  });

  it('zera quando ontem e hoje estão vazios', () => {
    expect(currentStreak(new Set(['2026-12-10']), '2026-12-20')).toBe(0);
  });
});
