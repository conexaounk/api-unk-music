# Migração do Supabase para Worker, D1 e R2

## Decisão de arquitetura

O Supabase permanece somente como provedor de autenticação. O portal continua obtendo o JWT pelo Supabase Auth e envia `Authorization: Bearer ...` ao Worker. O Worker valida o token com `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`, mas lê e grava os dados no D1 e os arquivos no R2.

O schema D1 usa nomes em português. A API do Worker mantém nomes de campos em inglês para não quebrar os componentes do portal. O mapeamento fica centralizado em `src/features/app/server/worker.ts`.

## Inventário encontrado no portal

As tabelas usadas diretamente pelo frontend são `profiles`, `djs`, `producers`, `admin_events`, `event_djs`, `agenda_items`, `user_projects`, `company_settings`, `dj_media`, `shared_media_links`, `notifications`, `frases_welcome`, `login_audio_config`, `artist_intakes`, `artistic_service_requests`, `artistic_service_catalog`, `artistic_service_investment_ranges`, `artistic_service_proposals`, `artist_workspace_files`, `artist_workspace_file_comments`, `artist_workspace_decisions`, `artist_workspace_posts` e `unk_artist_dossiers`. Também existem RPCs para criação de intake, dossiê, proposta e resposta pública.

A primeira versão do Worker já cobria o CRUD administrativo traduzido, intake público, propostas, dossiê, workspace, dashboard, presskit e dois buckets R2. As lacunas principais eram a compatibilidade de leitura pública de proposta, a exposição dos recursos de solicitações/propostas/intakes pelo CRUD comum e a documentação dos recursos que ainda não estavam migrados no frontend.

## Estado após esta etapa

- Mantidos os endpoints especializados de intake, dossiê e proposta, com validação de estado e autorização.
- Adicionada leitura pública `GET /api/artist-proposals/public?token=...`, equivalente ao RPC `get_artistic_proposal_by_token`.
- Adicionados aliases e recursos D1 para solicitações de serviço, propostas de serviço e cadastros de artistas, permitindo migração gradual sem acesso direto ao Postgres.
- Mantido o endpoint POST de proposta pública para respostas, sem expor dados privados antes do envio.
- Mantida a validação do JWT pelo Supabase Auth. Nenhum segredo de service role deve ser colocado no Worker.

## Matriz de migração do frontend

| Área | Rota Worker | D1/R2 | Estado |
|---|---|---|---|
| Perfis e permissões | `/api/perfis`, `/api/perfis/me`, `/api/permissoes/me` | `perfis`, `administradores`, `papeis_usuarios` | Worker pronto |
| DJs e produtores | `/api/djs`, `/api/produtores` | `djs`, `produtores` | Worker pronto |
| Agenda e eventos | `/api/app/agenda-items`, `/api/app/admin-events`, `/api/app/event-djs` | `itens_agenda`, `eventos_admin`, `eventos_djs` | Worker pronto |
| Projetos e configurações | `/api/app/projects`, `/api/app/settings` | `projetos_usuarios`, `configuracoes_empresa` | Worker pronto |
| Mídia e presskit | `/api/app/media`, `/api/app/public/presskit` | `midias_dj`, `links_midias_compartilhadas`, R2 | Worker pronto |
| Intake | `/api/artist-intakes/*`, `/api/app/artist-intakes` | `cadastros_artistas` | Worker pronto |
| Solicitações e catálogo | `/api/app/artistic-service-requests`, `/api/app/service-catalog`, `/api/app/investment-ranges` | tabelas `solicitacoes_*`, `catalogo_*`, `faixas_*` | Worker pronto nesta etapa |
| Propostas | `/api/artist-proposals/*`, `/api/app/artistic-service-proposals` | `propostas_servico_artistico` | Worker pronto nesta etapa |
| Dossiê | `/api/artist-intakes/:id/dossier` | `dossies_artistas_unk` e R2 | Worker pronto |
| Workspace | `/api/app/artist-workspace-*` | tabelas `*_area_artista` e R2 | Worker pronto |
| Notificações | `/api/app/notifications` | `notificacoes_servico_artistico` | Worker pronto |
| Áudio do login | `/api/app/audio-settings` | `configuracoes_audio_login` | CRUD pronto; upload R2 precisa ser apontado no frontend |
| Auth | Supabase Auth | não migrar nesta fase | Mantido no Supabase |

## Sequência segura de migração

1. Aplicar as migrations no D1 remoto e conferir contagens por tabela antes de alterar o frontend.
2. Configurar os segredos do Supabase Auth e as origens CORS reais no Worker.
3. Validar `/health`, preflight, JWT inválido, usuário comum e administrador.
4. Migrar uma área por vez. O primeiro corte recomendado é Projetos, seguido por Agenda e Configurações.
5. Migrar propostas, dossiê e workspace depois de validar as regras de autorização com contas de gestor e artista.
6. Migrar uploads para R2 e substituir URLs públicas do Supabase por URLs/rotas do Worker. Não copiar URLs antigas para novos registros.
7. Fazer dupla leitura temporária no frontend, comparar respostas e só então remover a chamada Supabase de cada área.
8. Manter o Supabase Postgres em modo somente leitura durante a janela de conferência. Desligar apenas quando não houver chamadas ativas e as contagens forem iguais.

## Critérios de aceite

- `pnpm run typecheck` do Worker sem erros.
- Cada rota protegida rejeita ausência de Bearer token e respeita o papel do usuário.
- Recursos com `ownerField` não permitem leitura ou alteração de registros de outro usuário.
- Recursos do workspace exigem `intake_id` válido e não permitem mover registros entre artistas.
- Propostas públicas só podem ser lidas quando já enviadas e só aceitam uma resposta válida dentro do prazo.
- Uploads rejeitam traversal, arquivo vazio e tamanho acima do limite.
- O frontend não usa service role nem acesso direto ao D1.

## Pendências para a troca do frontend

A troca completa do portal ainda deve ser feita por área. Os arquivos que permanecem com chamadas Supabase são os hooks de artistas, dossiê, proposta, workspace, áudio/login e alguns serviços legados. O Worker já possui o contrato necessário para que essas chamadas sejam substituídas sem alterar o schema D1.
