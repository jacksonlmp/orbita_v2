# Orbita v2

Painel pessoal modular (Dashboard, Financeiro, Projetos, Carro, TO DOs e, em breve, Leitura).

Stack: Next.js 15 · Tailwind 3 · Prisma + SQLite · TanStack Query · Recharts · Vitest.

## Rodando

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Abra http://localhost:3000.

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run test` — testes de domínio (recorrência, parcelamento, resumo)
- `npm run typecheck` / `npm run lint`
- `npm run db:reset` — recria o banco e roda a seed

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
