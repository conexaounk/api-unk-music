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
- `GET /api/artist-portal`
- `GET /api/artist-portal/files/:fileId`
- `GET /api/perfis`
- `GET /api/perfis/me`
- `GET|PUT /api/perfis/:perfilId`
- `GET /api/permissoes/me`
- `GET /api/djs`
- `GET /api/djs/:djId`
- `GET|POST /api/produtores`
- `GET|PUT|DELETE /api/produtores/:produtorId`
- `GET /api/app/dashboard`
- `GET|POST|DELETE /api/app/files/:bucket` para as categorias lógicas `artist-files`, `dj-presskit` e `login-audio`. Todas usam o bucket R2 `unk-music`; os arquivos são separados por prefixos `artist/`, `dj-media/`, `avatar-djs/`, `avatar-artistas/` e `audio/`. O áudio exige MIME `audio/*` e autenticação de gestor.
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
marcos do espaço do artista. A migration `0007_artist_portal.sql` adiciona a
visibilidade explícita das publicações no portal e vincula itens de agenda ao
cadastro de artista, evitando cruzamento entre workspaces.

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

O portal autenticado do artista usa `GET /api/artist-portal` e
`GET /api/artist-portal/files/:fileId`. O Worker identifica o artista pelo
Bearer token Supabase e exige contrato vigente; cada seção é filtrada pelos
módulos ativos do contrato. Publicações só aparecem quando `portal_visible` é
verdadeiro, e os downloads exigem módulo Creative Studio ativo, aprovação do
arquivo, cadastro correspondente e objeto dentro do prefixo R2 daquele artista.

Arquivos do Creative Studio são enviados primeiro para
`/api/app/files/artist-files`, com chave no formato
`artist/{intakeId}/studio/{pasta}/{uuid}-{nome}`, e depois registrados em
`artist-workspace-files`. Os prefixos permitem separar os materiais de cada
artista por área e pasta no mesmo bucket R2.
Tamanho, tipo e versão do arquivo são preenchidos pelo Worker. Atualizações e
exclusões de recursos vinculados a um artista exigem a versão observada em
`updated_at`; uma versão obsoleta retorna HTTP 409.

O portal não expõe os endpoints administrativos: a leitura do artista usa as
rotas autenticadas acima, que retornam somente o conteúdo publicado e os
materiais aprovados. A agenda administrativa usa `intake_id` e mantém o vínculo
com o cadastro para isolamento por artista.

As áreas operacionais estão disponíveis pelo CRUD `/api/app/:resource`:
`agenda-items`/`agenda` e `admin-events`, `user-projects`/`projects`,
`company-settings`/`settings`, `contracts`, `dj-media`/`media` e
`shared-media-links`. Agenda e projetos são filtrados pelo usuário autenticado;
contratos, mídia e configurações continuam restritos a administradores.

Login, sessão e logout continuam no Supabase Auth. O Worker valida o Bearer token
do Supabase, mas todas as operações de negócio usam exclusivamente Worker/D1/R2,
incluindo cadastro de artistas, contratos, dossiês, publicações do workspace,
agenda, produtores, configurações e arquivos. O frontend aponta para
`https://api.sejaunk.app` quando `VITE_UNK_API_URL` não é informado. Imagens
públicas de perfil são servidas pela rota pública do Worker, com chaves novas
sob `avatar-djs/`.

## Dependências de produção

- **D1**: banco `unk-music`, já criado, com as migrations em `migrations/`.
- **R2**: um único bucket `unk-music`, exposto pelo binding `FILES`. As pastas são prefixos das chaves: `audio/`, `avatar-djs/`, `avatar-artistas/`, `dj-media/` e `artist/`.
- **Áudio de login**: CRUD em `/api/app/audio-settings` e arquivos protegidos em `/api/app/files/login-audio?key=...`; novas chaves usam `audio/` e o frontend obtém Blob URLs autenticadas, sem Supabase Storage.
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
com dados de teste. `CORS_ORIGINS` é restrito aos domínios oficiais do portal;
os bindings `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` são provisionados como
secrets do Worker e não devem ser incluídos neste arquivo.

## Limites desta etapa

O Worker não substitui o Supabase Auth. A geração de conteúdo usa o gateway
Lovable em funções server-side do frontend, sem expor chaves ao navegador. O
Supabase não é usado como banco, API de negócio ou armazenamento de arquivos.
