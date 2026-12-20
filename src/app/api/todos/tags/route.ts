import { badRequest, handle, json, parseBody } from '@/lib/http';
import { tagSchema } from '@/lib/validators';
import { createTag, listTags } from '@/server/todos';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(await listTags()));

export const POST = handle(async (request: Request) => {
  const body = await parseBody(request, tagSchema);
  const result = await createTag(body);
  if (result === 'duplicate') throw badRequest('Já existe uma etiqueta com esse nome');
  return json(result, 201);
});
