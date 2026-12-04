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
- `GET /api/perfis`
- `GET /api/perfis/me`
- `GET|PUT /api/perfis/:perfilId`
- `GET /api/permissoes/me`
- `GET /api/djs`
- `GET /api/djs/:djId`
- `GET|POST /api/produtores`
- `GET|PUT|DELETE /api/produtores/:produtorId`
- `GET /api/app/dashboard`
- `GET|POST|DELETE /api/app/files/:bucket` para `artist-files` e `dj-presskit`
- `GET /api/app/:resource` e `GET|POST|PUT|PATCH|DELETE /api/app/:resource/:id`
- `GET /api/app/public/presskit?token=...`
- `POST /api/ai/chat`, `/api/ai/summary` e `/api/ai/dossier`

O CRUD administrativo `/api/app/:resource` expõe `profiles`, `company-settings`,
`user-projects`, `djs`, `dj-media`, `admin-events`, `agenda-items`, `event-djs`,
`producers`, `shared-media-links`, `welcome-phrases`, `audio-settings`,
`service-calendar-items`, `notifications`, `service-catalog`,
`investment-ranges`, `contracts` e os recursos do espaço do artista:
`artist-workspace-files`, `artist-workspace-file-comments`,
`artist-workspace-decisions`, `artist-workspace-posts`,
`artist-workspace-tasks` e `artist-workspace-milestones`. As rotas administrativas
exigem o Bearer token e a permissão de administrador; recursos do espaço do
artista são limitados ao cadastro informado. O presskit público valida o token
e sua expiração. Uploads são limitados a 20 MB para `artist-files` e 50 MB para
`dj-presskit`.

A migration `0006_artist_workspace.sql` adiciona as tabelas D1 de tarefas e
marcos do espaço do artista.

As áreas operacionais estão disponíveis pelo CRUD `/api/app/:resource`:
`agenda-items`/`agenda` e `admin-events`, `user-projects`/`projects`,
`company-settings`/`settings`, `contracts`, `dj-media`/`media` e
`shared-media-links`. Agenda e projetos são filtrados pelo usuário autenticado;
contratos, mídia e configurações continuam restritos a administradores.

Login, sessão e logout continuam no Supabase nesta fase. O Worker valida o Bearer token do Supabase, mas perfis, permissões, DJs e produtores são lidos do D1 com nomes de tabelas e campos em português. A UI continua apontando ao Supabase por enquanto; nenhum arquivo do frontend foi alterado nesta migração.

As três rotas de IA exigem Bearer token administrativo e usam as secrets
`SERVICE_URL_HERMESAGENT`, `SERVICE_FQDN_HERMESAGENT` e
`SERVICE_PASSWORD_HERMESAGENT`. O Worker tenta os endpoints OpenAI-compatible
`/v1/chat/completions` e `/chat/completions`, enviando a senha como Bearer token
e `X-API-Key`. O payload mínimo é `{ "prompt": "texto" }`; o modelo pode ser
informado em `model`, as mensagens em `messages` e o formato em `response_format`.

## Dependências de produção

- **D1**: banco `unk-music`, já criado, com as migrations em `migrations/`.
- **R2**: buckets `unk-music` e `dj-presskit`.
- **Supabase Auth temporário**: o Worker valida o Bearer token atual usando `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. Isso permite o deploy antes da troca do frontend, sem manter acesso direto do Worker ao Postgres.

## Desenvolvimento

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
npm run typecheck
```

Para aplicar migrations localmente:

```bash
npx wrangler d1 migrations apply unk-music --local
```

Para aplicar no banco remoto, confira o projeto e faça a aplicação explicitamente:

```bash
npx wrangler d1 migrations apply unk-music --remote
```

## Deploy

Configure o segredo que não deve entrar no Git:

```bash
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SERVICE_URL_HERMESAGENT
npx wrangler secret put SERVICE_FQDN_HERMESAGENT
npx wrangler secret put SERVICE_PASSWORD_HERMESAGENT
npm run deploy
```

Depois do deploy, valide `GET /health` e cada fluxo com dados de teste antes de alterar o frontend para usar a URL do Worker.

## Próximas etapas

O frontend continua usando Supabase diretamente; estas rotas ainda não foram
conectadas à UI. Login, sessão e logout também continuam no Supabase nesta fase.
Antes de migrar o frontend, valide cada fluxo com dados de teste, configure os
bindings/segredos e aplique as migrations no D1 remoto explicitamente. Fluxos
de IA com provedores externos além da integração Hermes configurável continuam
pendentes.
