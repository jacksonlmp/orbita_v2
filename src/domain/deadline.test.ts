import { describe, expect, it } from 'vitest';
import { describeDeadline } from './deadline';

const now = new Date('2026-12-28T18:00:00Z');

describe('deadline countdown', () => {
  it('counts days before the last one and hours on the last one', () => {
    expect(describeDeadline('2026-12-31', now).label).toBe('Expira em 3 dias');
    expect(describeDeadline('2026-12-29', now).label).toBe('Expira em 1 dia');
    expect(describeDeadline('2026-12-28', now).label).toBe('Expira em 9 horas');
    expect(describeDeadline('2026-12-26', now).label).toBe('Expirou há 2 dias');
  });
});
