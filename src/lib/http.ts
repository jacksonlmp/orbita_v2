import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { ZodError, type ZodTypeAny, z } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (message = 'Registro não encontrado') => new HttpError(404, message);

export const badRequest = (message: string) => new HttpError(400, message);

export async function parseBody<T extends ZodTypeAny>(request: Request, schema: T): Promise<z.infer<T>> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw badRequest('Corpo da requisição inválido');
  }
  return schema.parse(json);
}

export function handle<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      if (error instanceof ZodError) {
        return NextResponse.json(
          { error: error.issues[0]?.message ?? 'Dados inválidos', issues: error.issues },
          { status: 422 },
        );
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          return NextResponse.json({ error: 'Já existe um registro com esses dados' }, { status: 409 });
        }
        if (error.code === 'P2003') {
          return NextResponse.json({ error: 'Um registro relacionado não existe mais' }, { status: 422 });
        }
        if (error.code === 'P2025') {
          return NextResponse.json({ error: 'Registro não encontrado' }, { status: 404 });
        }
      }
      console.error(error);
      return NextResponse.json({ error: 'Erro interno' }, { status: 500 });
    }
  };
}

export const json = <T>(data: T, status = 200) => NextResponse.json(data, { status });
