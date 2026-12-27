export function sortByPosition<T extends { key: string }>(items: T[], positions: Map<string, number>): T[] {
  return items
    .map((item, index) => ({ item, index, position: positions.get(item.key) ?? index }))
    .sort((a, b) => a.position - b.position || a.index - b.index)
    .map(({ item }) => item);
}

export function mergeOrder(allKeys: string[], movedKeys: string[]): string[] {
  const moved = new Set(movedKeys);
  let next = 0;
  return allKeys.map((key) => (moved.has(key) ? movedKeys[next++] : key));
}
