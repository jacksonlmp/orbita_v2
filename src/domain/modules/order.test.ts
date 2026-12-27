import { describe, expect, it } from 'vitest';
import { mergeOrder, sortByPosition } from './order';

const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
const keys = (list: { key: string }[]) => list.map((item) => item.key);

describe('sortByPosition', () => {
  it('keeps the catalog order without stored positions', () => {
    expect(keys(sortByPosition(items, new Map()))).toEqual(['a', 'b', 'c']);
  });

  it('follows stored positions', () => {
    const positions = new Map([
      ['a', 2],
      ['b', 0],
      ['c', 1],
    ]);
    expect(keys(sortByPosition(items, positions))).toEqual(['b', 'c', 'a']);
  });
});

describe('mergeOrder', () => {
  it('reorders only the moved keys, leaving the others in place', () => {
    expect(mergeOrder(['a', 'x', 'b', 'c'], ['c', 'a', 'b'])).toEqual(['c', 'x', 'a', 'b']);
  });
});
