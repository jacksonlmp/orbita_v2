import { describe, expect, it } from 'vitest';
import { moveInList } from './ordering';
import { daysBetween, isPastDue, projectProgress } from './progress';

describe('moveInList', () => {
  it('moves forward and backward', () => {
    expect(moveInList(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a']);
    expect(moveInList(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b']);
  });

  it('inserts an id that is not in the list and clamps the index', () => {
    expect(moveInList(['a', 'b'], 'x', 99)).toEqual(['a', 'b', 'x']);
    expect(moveInList(['a', 'b'], 'x', -3)).toEqual(['x', 'a', 'b']);
  });
});

describe('progress', () => {
  it('uses cards first and milestones as fallback', () => {
    expect(projectProgress({ cards: 4, doneCards: 1, milestones: 2, doneMilestones: 2 })).toBe(0.25);
    expect(projectProgress({ cards: 0, doneCards: 0, milestones: 2, doneMilestones: 1 })).toBe(0.5);
    expect(projectProgress({ cards: 0, doneCards: 0, milestones: 0, doneMilestones: 0 })).toBe(0);
  });

  it('detects past due items', () => {
    expect(isPastDue('2026-12-01', '2026-12-20', false)).toBe(true);
    expect(isPastDue('2026-12-01', '2026-12-20', true)).toBe(false);
    expect(isPastDue(null, '2026-12-20', false)).toBe(false);
  });

  it('counts days between dates', () => {
    expect(daysBetween('2026-12-01', '2026-12-20')).toBe(19);
    expect(daysBetween('2026-12-20T10:00:00.000Z', '2026-12-20')).toBe(0);
  });
});
