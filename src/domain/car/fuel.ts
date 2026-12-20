export interface FuelSample {
  km: number | null;
  liters: number | null;
  amountCents: number;
}

export function averageConsumption(samples: FuelSample[]): number | null {
  const valid = samples.filter(
    (sample): sample is { km: number; liters: number; amountCents: number } =>
      sample.km !== null && sample.liters !== null && sample.liters > 0,
  );
  if (valid.length < 2) return null;
  const sorted = [...valid].sort((a, b) => a.km - b.km);
  const distance = sorted[sorted.length - 1].km - sorted[0].km;
  const liters = sorted.slice(1).reduce((sum, sample) => sum + sample.liters, 0);
  if (distance <= 0 || liters <= 0) return null;
  return distance / liters;
}

export function averagePricePerLiterCents(samples: FuelSample[]): number | null {
  const valid = samples.filter((sample) => sample.liters !== null && sample.liters > 0);
  const liters = valid.reduce((sum, sample) => sum + (sample.liters ?? 0), 0);
  if (liters <= 0) return null;
  return Math.round(valid.reduce((sum, sample) => sum + sample.amountCents, 0) / liters);
}
