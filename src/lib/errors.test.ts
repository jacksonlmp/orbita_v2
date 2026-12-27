import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { describeError, HttpError } from './errors';

describe('describeError', () => {
  it('tells to restart when the database client is outdated', () => {
    const error = new TypeError("Cannot read properties of undefined (reading 'findMany')");
    expect(describeError(error, true).body.code).toBe('OUTDATED_SERVER');
  });

  it('names the invalid fields', () => {
    const result = z.object({ amountCents: z.number({ message: 'obrigatório' }) }).safeParse({});
    expect(describeError(result.error, true).body.reason).toBe('Valor: obrigatório');
  });

  it('names the duplicated fields', () => {
    const error = new Prisma.PrismaClientKnownRequestError('dup', {
      code: 'P2002',
      clientVersion: '6',
      meta: { target: ['name'] },
    });
    expect(describeError(error, true)).toMatchObject({ status: 409 });
    expect(describeError(error, true).body.reason).toContain('Nome');
  });

  it('keeps the reason given by the application', () => {
    const error = new HttpError(409, 'Já existe', 'Motivo', 'Ação');
    expect(describeError(error, false).body).toMatchObject({ reason: 'Motivo', action: 'Ação' });
  });

  it('hides internal details outside development', () => {
    expect(describeError(new Error('segredo'), false).body.reason).not.toContain('segredo');
  });
});
