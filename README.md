# Orbita v2

Painel pessoal modular (Dashboard, Financeiro, Projetos, Carro, TO DOs e, em breve, Leitura).

Stack: Next.js 15 · Tailwind 3 · Prisma + PostgreSQL · TanStack Query · Recharts · Vitest.

## Rodando

```bash
npm install
cp .env.example .env
npm run db:up
npx prisma migrate dev
npm run db:seed
npm run dev
```

Para trazer os dados de um banco SQLite antigo, em um banco Postgres vazio (Node 22):

```bash
npm run db:import -- prisma/orbita.db
```

Abra http://localhost:3000.

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run test` — testes de domínio (recorrência, parcelamento, resumo)
- `npm run typecheck` / `npm run lint`
- `npm run db:reset` — recria o banco e roda a seed

Os testes precisam do Postgres local (`npm run db:up`); cada execução usa um schema temporário.

## Deploy

A Vercel publica a cada push. Variáveis de ambiente (Prisma Postgres):

- `DATABASE_URL`: a URL do console, com host `db.prisma.io`. O app troca para o pool
  (`pooled.db.prisma.io`) em `src/lib/database-url.ts`; as migrations do build usam a conexão direta.

## Módulos

O catálogo fica em `src/modules/registry.ts`. Para criar um novo módulo, adicione a entrada no catálogo
e crie a rota correspondente em `src/app/<modulo>/page.tsx`; módulos sem página mostram um placeholder.

## Padrão de erros

Toda rota usa `handle()` (`src/lib/http.ts`) e responde erros no formato:

```json
{ "code": "DUPLICATE", "error": "o que aconteceu", "reason": "por que", "action": "o que fazer" }
```

- Regras de negócio: `throw new HttpError(status, erro, motivo, acao)`.
- Falhas de validação, banco e servidor desatualizado são traduzidas em `src/lib/errors.ts`.
- Na tela, `api()` junta os três textos; consultas e alterações mostram o resultado em um aviso.
