import { NextResponse } from 'next/server';
import { type ZodTypeAny, z } from 'zod';
import { recordAudit, describeRequest } from '@/server/audit';
import { findSession } from '@/server/auth/session';
import { requestContext, runAsUser } from '@/server/context';
import { badRequest, describeError, HttpError } from './errors';

export { badRequest, HttpError };

export const notFound = (message = 'Registro não encontrado') => new HttpError(404, message);

export async function parseBody<T extends ZodTypeAny>(request: Request, schema: T): Promise<z.infer<T>> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw badRequest('Os dados enviados não puderam ser lidos');
  }
  return schema.parse(json);
}

function failure(error: unknown) {
  const { status, body } = describeError(error, process.env.NODE_ENV !== 'production');
  if (status >= 500) console.error(error);
  return NextResponse.json(body, { status });
}

function assertSameSite(request: Request) {
  if (request.method !== 'GET' && request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new HttpError(403, 'Requisição bloqueada', 'Ela veio de outro site.');
  }
}

export function handle<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      const request = args[0] as Request;
      assertSameSite(request);
      const session = await findSession(request);
      if (!session) {
        throw new HttpError(401, 'Sua sessão expirou', 'É preciso entrar novamente.', 'Faça login.');
      }
      return await runAsUser(session.userId, async () => {
        const response = await fn(...args);
        const { pathname } = new URL(request.url);
        const audited = !pathname.startsWith('/api/auth') && !pathname.startsWith('/api/account');
        if (request.method !== 'GET' && response.ok && audited) {
          const { action, detail } = describeRequest(request.method, pathname, requestContext()!.writes);
          await recordAudit(request, session.userId, action, detail);
        }
        return response;
      });
    } catch (error) {
      return failure(error);
    }
  };
}

export function handlePublic(fn: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      assertSameSite(request);
      return await fn(request);
    } catch (error) {
      return failure(error);
    }
  };
}

export const json = <T>(data: T, status = 200) => NextResponse.json(data, { status });
