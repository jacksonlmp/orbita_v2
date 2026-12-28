import { describe, expect, it } from 'vitest';
import { centsToInput, completeMoneyInput, maskMoneyInput, parseMoneyToCents } from './money';

describe('money input', () => {
  it('groups thousands while typing and completes the cents on blur', () => {
    expect(maskMoneyInput('1500')).toBe('1.500');
    expect(maskMoneyInput('1.5000,759')).toBe('15.000,75');
    expect(completeMoneyInput('1.500')).toBe('1.500,00');
    expect(centsToInput(-123456)).toBe('-1.234,56');
  });

  it('reads a grouped value without cents as thousands', () => {
    expect(parseMoneyToCents('1.500')).toBe(150000);
    expect(parseMoneyToCents('12.5')).toBe(1250);
  });
});
