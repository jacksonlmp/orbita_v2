import { describe, expect, it } from 'vitest';
import { averageConsumption, averagePricePerLiterCents } from './fuel';

describe('averageConsumption', () => {
  it('usa a distância total dividida pelos litros após o primeiro abastecimento', () => {
    const result = averageConsumption([
      { km: 10000, liters: 40, amountCents: 24000 },
      { km: 10400, liters: 40, amountCents: 24000 },
      { km: 10900, liters: 50, amountCents: 30000 },
    ]);
    expect(result).toBeCloseTo(900 / 90);
  });

  it('retorna null sem dados suficientes', () => {
    expect(averageConsumption([{ km: 10000, liters: 40, amountCents: 1 }])).toBeNull();
    expect(
      averageConsumption([
        { km: null, liters: 40, amountCents: 1 },
        { km: null, liters: 40, amountCents: 1 },
      ]),
    ).toBeNull();
  });
});

describe('averagePricePerLiterCents', () => {
  it('calcula o preço médio por litro', () => {
    expect(
      averagePricePerLiterCents([
        { km: null, liters: 40, amountCents: 24000 },
        { km: null, liters: 10, amountCents: 6500 },
      ]),
    ).toBe(610);
  });

  it('ignora abastecimentos sem litros', () => {
    expect(averagePricePerLiterCents([{ km: null, liters: null, amountCents: 5000 }])).toBeNull();
  });
});
