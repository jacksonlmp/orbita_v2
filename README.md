# Orbita v2

Painel pessoal modular (Dashboard, Financeiro e, em breve, Projetos, Carro, TO DOs e Leitura).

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
