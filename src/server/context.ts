import { AsyncLocalStorage } from 'node:async_hooks';

export interface RecordedWrite {
  model: string;
  label: string | null;
}

export interface RequestContext {
  userId: string;
  writes: RecordedWrite[];
}

const storage = new AsyncLocalStorage<RequestContext>();

export const requestContext = () => storage.getStore();

export function currentUserId(): string {
  const context = storage.getStore();
  if (!context) throw new Error('Acesso a dados sem usuário autenticado');
  return context.userId;
}

export function runAsUser<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  return storage.run({ userId, writes: [] }, async () => await fn());
}
