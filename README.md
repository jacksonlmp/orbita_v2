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

A seed cria a conta `demo@orbita.local` (senha `orbita-demo-123`), só em Postgres local.

## Contas e segurança

- Cadastro, login e recuperação de senha em `/cadastro`, `/entrar` e `/esqueci-senha`; dados e Audit Log em `/conta`.
- Senhas guardadas como hash `scrypt` com salt; sessões em cookie `HttpOnly`, com apenas o hash no banco.
- Cada registro pertence a um usuário. O filtro é aplicado em `src/server/ownership.ts`, e uma consulta
  sem usuário autenticado falha. Toda rota autenticada usa `handle()`; as abertas usam `handlePublic()`.
- Sem `RESEND_API_KEY` e `EMAIL_FROM`, o link de recuperação aparece no terminal em desenvolvimento
  e não é enviado em produção. Em produção, defina também `APP_URL`.

Dados criados antes das contas ficam sem dono e invisíveis. Depois de se cadastrar, rode uma vez, com o
`DATABASE_URL` do banco que tem os dados:

```bash
npm run auth:claim -- seu@email.com
```

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run test` — testes de domínio (recorrência, parcelamento, resumo)
- `npm run typecheck` / `npm run lint`
- `npm run db:reset` — recria o banco e roda a seed

Os testes precisam do Postgres local (`npm run db:up`); cada execução usa um schema temporário.

## Deploy

A produção é publicada pelo GitHub Actions (job `Deploy de produção` em `.github/workflows/ci.yml`), só
depois de o CI passar na `main`. A integração da Vercel continua publicando os previews dos PRs, e o deploy
automático dela para a `main` fica desligado em `vercel.json`.

Secrets do repositório no GitHub (Settings → Secrets and variables → Actions):

- `VERCEL_TOKEN`: token criado em vercel.com/account/tokens.
- `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID`: o ID do time (`orgId`) e o ID do projeto, que aparecem na pasta
  `.vercel` depois de `npx vercel link` (`project.json`, ou `repo.json` em `projects[].id`).

Variáveis de ambiente na Vercel (Prisma Postgres):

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
