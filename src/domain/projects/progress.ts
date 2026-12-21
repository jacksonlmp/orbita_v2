export function projectProgress(input: {
  cards: number;
  doneCards: number;
  milestones: number;
  doneMilestones: number;
}): number {
  if (input.cards > 0) return input.doneCards / input.cards;
  if (input.milestones > 0) return input.doneMilestones / input.milestones;
  return 0;
}

export const isPastDue = (date: string | null, today: string, done: boolean): boolean =>
  !done && date !== null && date < today;

export function daysBetween(from: string, to: string): number {
  const toMs = (value: string) => {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toMs(to) - toMs(from)) / 86_400_000);
}
