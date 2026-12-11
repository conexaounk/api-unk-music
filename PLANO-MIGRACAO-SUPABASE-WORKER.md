# Plano de migração do Supabase para Worker, D1 e R2

## Decisão de arquitetura

O Supabase permanece somente como provedor de autenticação. O portal obtém a sessão pelo Supabase Auth e envia o JWT ao Worker. O Worker valida o token com o Supabase Auth, mas lê e grava dados no D1 e arquivos no R2.

O schema do D1 permanece em português. A API do Worker usa campos em inglês para evitar alterações desnecessárias nos componentes do portal. O mapeamento fica centralizado em `src/features/app/server/worker.ts`.

A migração será feita por módulo. Cada corte remove as chamadas de banco e storage do Supabase daquele módulo, mantém o Auth e termina com testes, build e publicação separados.

## Estado já concluído

As seguintes áreas já usam o Worker no frontend:

- Intakes administrativos e listagem de artistas.
- Catálogo, solicitações, rascunhos e envio de propostas.
- Leitura e resposta pública de propostas.
- Ativação de contratos.
- Respostas do intake e leitura de logos pelo R2.
- Conteúdo do workspace, incluindo criação, edição e exclusão com controle de concorrência.

Commits atuais:

- Backend: `7d3ae05`.
- Frontend: `55317b9`.

O Worker já possui rotas especializadas para dossiê, intake público, answers, propostas e contratos. Também possui CRUD genérico para recursos do workspace, pessoas, agenda, projetos, configurações, notificações e áudio.

## Inventário restante do frontend

As chamadas de dados que ainda não foram migradas estão concentradas nestes grupos:

| Grupo | Arquivos principais | Dependências | Prontidão do Worker |
|---|---|---|---|
| Creative Studio | `useStudio.ts`, `useWorkspaceAdmin.ts` | CRUD de materiais, comentários, decisões e upload R2 | CRUD pronto; o frontend ainda usa o bucket Supabase `studio-files` |
| Dossiê | `useDossier.ts` | Leitura, revisão, publicação, capa e resumo | Rotas de leitura, gravação e retirada de publicação prontas; upload de capa precisa usar R2 |
| Intake público | `publicIntake.ts` | Leitura por token, salvamento e upload de logo | Rotas POST prontas; falta trocar o cliente frontend e seus testes |
| Intake gerenciado e resumo | `managedIntake.functions.ts`, `summary.functions.ts` | Server functions e geração de resumo | Rota de intake gerenciado pronta; resumo ainda mistura geração e persistência no Supabase |
| Áudio de login | `audioConfigService.ts` | CRUD, upload, URL e remoção | Migrado: CRUD no D1 e arquivos no binding R2 `LOGIN_AUDIO`, prefixo `login-audio/` |
| Projetos e configurações | `ProjectsPage.tsx`, `SettingsPage.tsx` | CRUD de projetos, perfil e configurações da empresa | Recursos Worker prontos |
| Agenda e eventos | `AgendaPage.tsx` | Agenda, eventos e vínculos com DJs | Recursos Worker prontos |
| DJs e produtores | `DJManagementPage.tsx`, `ProducersPage.tsx`, `djService.ts` | CRUD, mídias, presskit e associações | Rotas principais prontas; uploads e fluxos compostos precisam de adaptação |
| Dashboard e layout | `DashboardPage.tsx`, `WorkspaceLayout.tsx` | consultas compostas, frases e permissões | Dashboard Worker pronto; layout deve manter somente checagens de Auth ou usar permissões do Worker |
| Presskit público | `PublicPresskitPage.tsx`, `lib/presskit.ts` | leitura pública e arquivos | Rota pública do Worker pronta; necessita validar contrato com a página |

Tipos importados de `integrations/supabase/types` não são chamadas de backend. Eles podem permanecer temporariamente, mas devem ser substituídos por tipos de API quando cada módulo for estabilizado.

## Sequência recomendada

### 1. Migrar o Creative Studio

Começar por `useStudio.ts`. O Worker já expõe:

- `GET /api/app/artist-workspace-files?intake_id=...`.
- `POST`, `PATCH` e `DELETE` para `artist-workspace-files`.
- `GET` e `POST` para `artist-workspace-file-comments`.
- `GET`, `POST`, `PATCH` e `DELETE` para `artist-workspace-decisions`.
- `POST /api/app/files/artist-files` para upload no R2.
- `GET /api/app/files/artist-files?key=...` para leitura protegida.

O frontend deve fazer upload no R2 antes de registrar o material no D1. O registro deve usar caminhos no formato `artist/{intakeId}/...`. Se o registro no D1 falhar, o frontend deve tentar remover o objeto recém-enviado, sem apagar arquivos antigos usados por outros registros.

A edição e a exclusão devem enviar `updated_at` observado. O Worker já rejeita versões antigas com HTTP 409. Comentários devem usar `intake_id` e `file_id`; a autoria deve ser definida no Worker, não pelo navegador.

Critérios de aceite:

- Um gestor não acessa materiais de outro intake.
- Um arquivo fora do prefixo do intake é rejeitado.
- Upload, registro D1, leitura, edição e exclusão funcionam com R2.
- Conflito de versão mostra uma mensagem para atualizar a página.
- Arquivos antigos não são removidos ao substituir um material.

### 2. Migrar o painel administrativo do workspace

Depois de estabilizar `useStudio.ts`, migrar `useWorkspaceAdmin.ts`. Esse hook duplica parte da lógica do Studio e também acessa tarefas, posts, marcos, decisões e agenda.

Mapeamento:

- `tasks` → `/api/app/artist-workspace-tasks`.
- `studio` → `/api/app/artist-workspace-files` e `/api/app/files/artist-files`.
- `social` → `/api/app/artist-workspace-posts`.
- `milestones` → `/api/app/artist-workspace-milestones`.
- `decisions` → `/api/app/artist-workspace-decisions`.
- `agenda` → `/api/app/agenda-items?user_id=...` ou uma rota específica se a autorização exigir consulta administrativa por artista.

O hook deve compartilhar o cliente de upload e as funções de serialização com `useStudio`. Não deve manter um segundo cliente Supabase tipado como `workspaceDb`.

Antes do corte, confirmar se o formulário administrativo precisa enviar `created_by`. Esse campo deve ser ignorado ou preenchido pelo Worker. O navegador não deve escolher o autor de uma operação.

### 3. Migrar o dossiê e suas capas

Migrar `useDossier.ts` usando:

- `GET /api/artist-intakes/:id/dossier`.
- `PUT /api/artist-intakes/:id/dossier`.
- `POST /api/artist-intakes/:id/dossier/unpublish`.
- Upload R2 por `/api/app/files/artist-files`.

A revisão continua sendo controlada por `expectedRevision`. O Worker já usa atualização condicional no D1 e responde 409 quando a revisão mudou.

A capa deve ser enviada para uma chave controlada, por exemplo `artist/{intakeId}/dossier-covers/{uuid}.webp`. O documento deve receber uma URL do Worker ou um identificador de arquivo compatível com leitura protegida. Não gravar novas URLs públicas do Supabase.

A geração de resumo será separada da persistência. Primeiro, o hook deve salvar o resumo pelo endpoint do dossiê. Depois, `summary.functions.ts` e `dossier.functions.ts` devem ser migrados para que a geração também leia e grave pelo Worker. A geração de IA não deve receber credenciais D1 ou Supabase no navegador.

### 4. Migrar o intake público

Migrar `publicIntake.ts` somente depois de validar o fluxo com token expirado e token já concluído. O contrato existente no Worker é:

- `POST /api/artist-intakes/public` com `{ action: "get", token }`.
- `POST /api/artist-intakes/public` com `{ action: "save", token, answers, logoPath, logoName, finish, consent }`.
- `POST /api/artist-intakes/logo` com `multipart/form-data` contendo `token` e `file`.

Esse módulo não usa sessão autenticada. Portanto, ele deve chamar o Worker sem Bearer token e depender somente da validação do token de convite no Worker.

O upload da logo deve continuar ocorrendo antes do salvamento das respostas. O Worker valida que o caminho pertence ao intake do token. Testar também arquivo vazio, tipo inválido, tamanho acima do limite e convite expirado.

### 5. Migrar funções server-side de intake e resumo

Substituir as consultas diretas nas funções:

- `managedIntake.functions.ts` → `/api/artist-intakes/managed`.
- `dossier.functions.ts` → endpoints do dossiê e, quando necessário, endpoint de geração de IA.
- `summary.functions.ts` → endpoint de resumo ou fluxo server-side que persista no Worker.

Essa etapa deve remover o uso de `context.supabase.from` e `context.supabase.rpc` para dados de negócio. O Supabase Auth pode continuar na camada de autenticação das server functions até que o chamador seja transferido para o cliente Worker.

### 6. Migrar áudio do login

O armazenamento foi definido no binding dedicado `LOGIN_AUDIO`, apontando para o bucket R2 `unk-music-audio`. Todas as chaves usam o prefixo `login-audio/`; upload, leitura e exclusão passam por `/api/app/files/login-audio` e exigem JWT de gestor.

Depois:

- Manter `/api/app/audio-settings` para CRUD no D1, com aliases `audio_duration`, `trim_start`, `trim_end` e `is_active`.
- Usar `/api/app/files/login-audio` para upload, leitura e remoção protegidos.
- Trocar URLs públicas do Supabase por URLs do Worker ou Blob URLs obtidas com Bearer token.
- Validar tamanho, MIME type e duração no frontend e no Worker.

### 7. Migrar telas administrativas gerais

A ordem sugerida é Projetos e Configurações, Agenda e Eventos, DJs e Produtores, Dashboard e Presskit público. Todas devem usar `artistWorkerRequest` e tipos de resposta próprios.

Para fluxos compostos, não repetir no frontend joins que pertencem ao backend. Se uma tela precisa de várias tabelas para uma visão única, criar uma rota de consulta composta no Worker em vez de fazer várias consultas independentes do navegador.

Uploads de DJ, produtor e presskit devem seguir o mesmo modelo do Studio: upload R2, registro D1 e limpeza compensatória se o registro falhar.

## Regras de segurança para cada corte

- O navegador nunca recebe service role ou acesso direto ao D1.
- O Supabase só é chamado pelo frontend para Auth e obtenção do JWT.
- Recursos com `intake_id` sempre validam o intake no Worker.
- Recursos com proprietário filtram pelo usuário autenticado no Worker.
- Campos de autoria, revisão, aprovação e timestamps não são confiados ao cliente.
- Uploads recusam `..`, caminhos fora do prefixo permitido, arquivo vazio e tamanho acima do limite.
- Operações de edição e exclusão enviam uma versão observada quando o dado é concorrente.
- Rotas públicas aceitam apenas o token público específico do fluxo.

## Validação por etapa

Cada módulo deve cumprir esta sequência:

1. Criar ou ajustar testes de contrato do Worker.
2. Migrar o hook ou serviço sem alterar o formato usado pelos componentes.
3. Adicionar testes do hook para sucesso, erro, autorização e concorrência.
4. Executar lint dos arquivos alterados, suíte completa e build do frontend.
5. Executar `pnpm run typecheck` no Worker.
6. Conferir que `rg -n "supabase|supabase\.from|supabase\.rpc|supabase\.storage|supabase\.functions"` não encontra chamadas de dados no módulo migrado.
7. Publicar backend e frontend em commits separados.
8. Fazer smoke test com conta de gestor, artista quando aplicável, token público e arquivo R2.

## Rollback

Cada módulo deve ser publicado em um commit próprio. Se uma rota falhar em produção, o rollback do frontend deve apontar para o commit anterior sem desfazer as rotas do Worker. As rotas novas permanecem compatíveis durante a janela de observação.

Não remover tabelas ou dados do Supabase durante a migração. Manter o Postgres em modo somente leitura até que todas as chamadas de dados tenham sido removidas, as contagens do D1 tenham sido conferidas e os smoke tests tenham passado.

## Critérios para concluir a migração

A migração estará concluída quando:

- O frontend usar Supabase somente em Auth e nos tipos legados ainda não executados.
- Todas as leituras e gravações de negócio passarem pelo Worker.
- Todos os arquivos novos forem gravados no R2.
- As tabelas D1 em português forem a fonte operacional do portal.
- Os testes cobrirem autorização, isolamento por usuário/intake, concorrência e uploads.
- Não existirem chamadas diretas de PostgREST, Storage, RPC ou Edge Functions para dados de negócio.
- O Supabase Postgres puder ser desativado sem alterar o login.
