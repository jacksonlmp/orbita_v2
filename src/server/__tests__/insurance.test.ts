import { beforeAll, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { createInsurance, deleteInsurance, listInsurances, updateInsurance } from '../insurance';
import { createVehicle } from '../vehicles';

const session = vi.hoisted(() => ({ userId: 'insurance-user' }));

vi.mock('../context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../context')>()),
  currentUserId: () => session.userId,
}));

beforeAll(async () => {
  await prisma.user.upsert({
    where: { id: session.userId },
    update: {},
    create: { id: session.userId, name: 'Seguro', email: 'seguro@orbita.local', passwordHash: 'x' },
  });
});

const details = {
  insurer: 'Porto',
  policyNumber: null,
  assistancePhone: null,
  startDate: '2027-01-01',
  endDate: '2027-12-31',
  premiumCents: 100_000,
  deductibleCents: null,
  coverage: null,
};

describe('car insurance', () => {
  it('splits the premium, reprices only open installments and removes them with the policy', async () => {
    await createVehicle({
      name: 'Celta',
      brand: 'GM',
      model: 'Celta',
      year: null,
      plate: null,
      currentKm: 0,
    });
    const id = await createInsurance({
      ...details,
      installments: 3,
      paidInstallments: 1,
      nextDueDate: '2027-02-10',
    });
    const [created] = await listInsurances();
    expect(created.installments.map((entry) => [entry.dueDate, entry.amountCents, entry.paid])).toEqual([
      ['2027-01-10', 33_334, true],
      ['2027-02-10', 33_333, false],
      ['2027-03-10', 33_333, false],
    ]);
    expect(created.installments[0].category?.name).toBe('Seguro');

    await updateInsurance(id, { ...details, premiumCents: 113_334, nextDueDate: '2027-02-20' });
    const [updated] = await listInsurances();
    expect(updated.installments.map((entry) => [entry.dueDate, entry.amountCents])).toEqual([
      ['2027-01-10', 33_334],
      ['2027-02-20', 40_000],
      ['2027-03-20', 40_000],
    ]);

    await deleteInsurance(id);
    expect(await prisma.entry.count()).toBe(0);
  });
});
