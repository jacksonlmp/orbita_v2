export function clientInfo(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return {
    ip: request.headers.get('x-real-ip') ?? forwarded ?? 'desconhecido',
    userAgent: request.headers.get('user-agent')?.slice(0, 300) ?? null,
  };
}
