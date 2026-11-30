# API UNK Music

Worker independente da UNK Music para as rotas de gestão de artistas, usando Cloudflare Workers, D1 e R2.

## Escopo desta primeira extração

Este repositório separa do `unkportal` a API que já estava implementada em `functions/api`:

- `GET|POST /api/artist-intakes`
- `POST /api/artist-intakes/managed`
- `POST /api/artist-intakes/public`
- `GET /api/artist-intakes/:intakeId/answers`
- `POST /api/artist-intakes/:intakeId/request`
- `GET|PUT /api/artist-intakes/:intakeId/dossier`
- `POST /api/artist-intakes/:intakeId/dossier/unpublish`
- `GET|POST /api/artist-intakes/logo`
- `POST /api/artist-proposals/draft`
- `POST /api/artist-proposals/:proposalId/send`
- `POST /api/artist-proposals/public`

A UI continua apontando para o Supabase por enquanto. Nenhum arquivo do frontend foi alterado nesta migração.

## Dependências de produção

- **D1**: banco `unk-music`, já criado, com as migrations em `migrations/`.
- **R2**: buckets `unk-music` e `dj-presskit`.
- **Supabase Auth temporário**: o Worker valida o Bearer token atual usando `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. Isso permite o deploy antes da troca do frontend, sem manter acesso direto do Worker ao Postgres.

## Desenvolvimento

```bash
pnpm install
cp .dev.vars.example .dev.vars
pnpm dev
pnpm test
pnpm typecheck
pnpm lint
```

Para aplicar migrations localmente:

```bash
pnpm wrangler d1 migrations apply unk-music --local
```

Para aplicar no banco remoto, confira o projeto e faça a aplicação explicitamente:

```bash
pnpm wrangler d1 migrations apply unk-music --remote
```

## Deploy

Configure o segredo que não deve entrar no Git:

```bash
pnpm wrangler secret put SUPABASE_PUBLISHABLE_KEY
pnpm wrangler secret put SUPABASE_URL
pnpm deploy
```

Depois do deploy, valide `GET /health` e cada fluxo com dados de teste antes de alterar o frontend para usar a URL do Worker.

## O que ainda não está migrado

O frontend ainda usa Supabase diretamente para autenticação, DJs, produtores, agenda, projetos, configurações, storage, presskit, Creative Studio, conteúdo e operações de workspace. Esses fluxos não foram inventados nem alterados neste repositório; devem receber endpoints próprios em etapas posteriores.
