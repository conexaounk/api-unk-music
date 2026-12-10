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
- `GET /api/artist-proposals/public?token=...`
- `POST /api/artist-proposals/respond`
- `POST /api/artist-contracts/activate`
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

## Workspace administrativo

O Worker disponibiliza os recursos administrativos do workspace em
`/api/app/artist-workspace-posts`, `artist-workspace-files`,
`artist-workspace-file-comments`, `artist-workspace-decisions`,
`artist-workspace-tasks`, `artist-workspace-milestones` e
`artist-workspace-agenda`. As rotas usam o CRUD genérico
`/api/app/:resource`. Posts, arquivos, decisões, tarefas e marcos recebem
`intake_id` no corpo ao criar e na query string ao ler ou alterar. A agenda
usa `intake_id` na query string em todas as operações e deriva o usuário-alvo
do cadastro vinculado.
Comentários recebem `intake_id` na query string; a criação também recebe
`file_id` no corpo.

Arquivos do Creative Studio são enviados primeiro para
`/api/app/files/artist-files`, com chave no formato
`artist/{intakeId}/studio/{pasta}/{uuid}-{nome}`, e depois registrados em
`artist-workspace-files`. Os prefixos permitem separar os materiais de cada
artista por área e pasta no mesmo bucket R2.
Tamanho, tipo e versão do arquivo são preenchidos pelo Worker. Atualizações e
exclusões de recursos vinculados a um artista exigem a versão observada em
`updated_at`; uma versão obsoleta retorna HTTP 409.

Esses endpoints são administrativos. A leitura autenticada pelo próprio
artista e a regra de quais posts estão visíveis no portal ainda precisam ser
implementadas antes de abrir o workspace para artistas.

As áreas operacionais estão disponíveis pelo CRUD `/api/app/:resource`:
`agenda-items`/`agenda` e `admin-events`, `user-projects`/`projects`,
`company-settings`/`settings`, `contracts`, `dj-media`/`media` e
`shared-media-links`. Agenda e projetos são filtrados pelo usuário autenticado;
contratos, mídia e configurações continuam restritos a administradores.

Login, sessão e logout continuam no Supabase. O Worker valida o Bearer token do
Supabase, mas os recursos que já foram extraídos são lidos e gravados no D1,
com arquivos nos buckets R2. O frontend aponta para `https://api.sejaunk.app`
quando `VITE_UNK_API_URL` não é informado; nesta etapa, a UI ativa o Worker
explicitamente para Projetos com `VITE_UNK_WORKER_RESOURCES=projects` e mantém
as demais áreas previstas no contrato em Supabase.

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
npm run deploy
```

Depois do deploy, valide `GET /health`, o preflight CORS e os fluxos autenticados
com dados de teste. Durante a construção, `CORS_ORIGINS = "*"` libera qualquer
origem no navegador; isso não remove a autenticação Bearer nem as permissões das
rotas. Antes da produção, restrinja `CORS_ORIGINS` aos domínios oficiais.

## Limites desta etapa

O Worker não substitui o Supabase Auth. Fluxos de IA e as áreas explicitamente
mantidas no Supabase pelo contrato do portal continuam fora da extração para
evitar duplicar RPCs, políticas e Storage durante a migração incremental.
