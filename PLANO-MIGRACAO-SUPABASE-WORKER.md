# Arquitetura UNK: Supabase Auth, Worker, D1 e R2

## Decisão de arquitetura

O Supabase permanece somente como provedor de autenticação. O portal obtém a sessão pelo Supabase Auth e envia o JWT ao Worker. O Worker valida o token, mas lê e grava dados de negócio no D1 e arquivos no R2.

Nenhuma rota de negócio usa PostgREST, Supabase Storage, RPC ou Edge Functions. O navegador não recebe service role nem acesso direto ao D1.

## Estado atual

Todas as áreas operacionais do portal usam `artistWorkerRequest` e as rotas do Worker, incluindo:

- artistas, intakes, respostas, dossiês e propostas;
- contratos, projetos, agenda, eventos e notificações;
- configurações, produtores, DJs, mídias e presskits;
- workspace do artista, publicações, tarefas, decisões e marcos;
- áudio de login.

Os dados são persistidos nas tabelas D1. Uploads passam pelos endpoints autenticados do Worker e são gravados no único bucket R2 `unk-music`, pelo binding `FILES`. As categorias são pastas lógicas nos prefixos das chaves: `artist/`, `dj-media/`, `avatar-djs/`, `avatar-artistas/` e `audio/`. A interface cria Blob URLs temporárias para reprodução autenticada.

Tipos importados de `integrations/supabase/types` são apenas tipos legados e não representam chamadas de backend. Eles podem ser substituídos gradualmente por tipos de resposta do Worker, sem alterar a regra de que a execução de negócio ocorre no Worker.

## Regras de segurança

- O Supabase só é chamado pelo frontend e pelo Worker para autenticação e validação do JWT.
- Recursos com `intake_id` validam o intake no Worker.
- Recursos com proprietário são filtrados pelo usuário autenticado no Worker.
- Campos de autoria, revisão, aprovação e timestamps não são confiados ao cliente.
- Uploads recusam `..`, caminhos fora do prefixo permitido, arquivo vazio e tamanho acima do limite.
- Operações concorrentes de edição e exclusão usam a versão observada e retornam HTTP 409 quando necessário.
- Rotas públicas aceitam apenas o token específico de cada fluxo.

## Arquivos e URLs públicas

O Creative Studio, presskits, mídias de DJ, avatares e áudio usam o bucket R2 `unk-music`; cada área é separada por prefixo de pasta. Arquivos protegidos são lidos por endpoints do Worker com Bearer token.

Imagens públicas de perfil de DJ usam a rota pública do Worker. O domínio da API é `https://api.sejaunk.app`, configurável por `VITE_UNK_API_URL`.

## Validação

Cada alteração deve cumprir esta sequência:

1. adicionar ou ajustar testes de contrato do Worker quando a rota mudar;
2. testar o serviço ou hook do frontend para sucesso, erro e autorização;
3. executar a suíte do frontend e o build de produção;
4. executar `pnpm run typecheck` no Worker;
5. confirmar que não surgiram chamadas `supabase.from`, `supabase.rpc`, `supabase.storage` ou `supabase.functions` para dados de negócio;
6. publicar frontend e backend em commits separados;
7. fazer smoke test com conta de gestor e arquivos R2 quando o fluxo envolver autorização ou upload.

A migração é considerada concluída quando o Supabase puder ser desativado como banco, API ou storage sem alterar login, sessão e logout.
