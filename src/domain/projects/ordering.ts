export function moveInList(ids: string[], id: string, toIndex: number): string[] {
  const without = ids.filter((item) => item !== id);
  const index = Math.max(0, Math.min(toIndex, without.length));
  return [...without.slice(0, index), id, ...without.slice(index)];
}
