import { NextResponse } from 'next/server';
import { type ZodTypeAny, z } from 'zod';
import { describeError, HttpError } from './errors';

export { HttpError };

export const notFound = (message = 'Registro não encontrado') => new HttpError(404, message);

export const badRequest = (message: string) => new HttpError(400, message);

export async function parseBody<T extends ZodTypeAny>(request: Request, schema: T): Promise<z.infer<T>> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw badRequest('Os dados enviados não puderam ser lidos');
  }
  return schema.parse(json);
}

export function handle<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      const { status, body } = describeError(error, process.env.NODE_ENV !== 'production');
      if (status >= 500) console.error(error);
      return NextResponse.json(body, { status });
    }
  };
}

export const json = <T>(data: T, status = 200) => NextResponse.json(data, { status });
