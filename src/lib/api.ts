import { isPublicPath } from './public-paths';

export class ApiError extends Error {
  constructor(
    public status: number,
    error: string,
    public reason?: string,
    public action?: string,
  ) {
    super([error, reason, action].filter(Boolean).join('\n'));
  }
}

export async function api<T>(url: string, init?: Omit<RequestInit, 'body'> & { body?: unknown }): Promise<T> {
  const { body, headers, ...rest } = init ?? {};
  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      0,
      'Sem conexão com o servidor',
      'Ele parece estar parado ou a rede caiu.',
      'Confira se o npm run dev está rodando.',
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined' && !isPublicPath(window.location.pathname)) {
      window.location.assign('/entrar');
    }
    if (data?.error) throw new ApiError(response.status, data.error, data.reason, data.action);
    throw new ApiError(
      response.status,
      'O servidor não conseguiu responder',
      `Resposta HTTP ${response.status} sem detalhes.`,
      'Veja o terminal do servidor.',
    );
  }
  return data as T;
}
