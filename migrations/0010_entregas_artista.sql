-- Contador de entregas por artista.
--
-- cotas_entrega_artista: o que foi contratado (quantidade, janela de datas e
--   quando as entregas começam). Pode existir antes do contrato estar ativo,
--   por isso contrato_id é opcional.
-- entregas_artista: cada peça ou item entregável, do briefing até "entregue".
--   Só conta para a cota quando situacao = 'entregue'.
--
-- Datas de cota são 'AAAA-MM-DD' (dia civil, fuso America/Sao_Paulo).
-- entregue_em é preenchido pelo front ao marcar a entrega como 'entregue'.

CREATE TABLE IF NOT EXISTS cotas_entrega_artista (
  id TEXT PRIMARY KEY NOT NULL,
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  contrato_id TEXT REFERENCES contratos_artistas_unk(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL DEFAULT 'conteudo'
    CHECK (tipo IN ('conteudo', 'documento', 'reuniao', 'ajuste', 'outro')),
  rotulo TEXT NOT NULL CHECK (length(rotulo) BETWEEN 2 AND 140),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  periodo TEXT NOT NULL DEFAULT 'total' CHECK (periodo IN ('total', 'mensal')),
  inicia_em TEXT NOT NULL
    CHECK (inicia_em GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  termina_em TEXT NOT NULL
    CHECK (termina_em GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  inicio_entregas_em TEXT
    CHECK (inicio_entregas_em IS NULL
      OR inicio_entregas_em GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  observacao TEXT NOT NULL DEFAULT '',
  criado_por TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (termina_em >= inicia_em),
  CHECK (inicio_entregas_em IS NULL
    OR (inicio_entregas_em >= inicia_em AND inicio_entregas_em <= termina_em))
);

CREATE TABLE IF NOT EXISTS entregas_artista (
  id TEXT PRIMARY KEY NOT NULL,
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  cota_id TEXT REFERENCES cotas_entrega_artista(id) ON DELETE SET NULL,
  projeto_criativo_id TEXT REFERENCES projetos_criativos_artista(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL CHECK (length(titulo) BETWEEN 2 AND 160),
  formato TEXT NOT NULL DEFAULT 'outro'
    CHECK (formato IN ('post_estatico', 'carrossel', 'reel', 'story', 'video', 'documento', 'outro')),
  situacao TEXT NOT NULL DEFAULT 'briefing'
    CHECK (situacao IN ('briefing', 'producao', 'revisao', 'aprovada', 'entregue')),
  briefing TEXT NOT NULL DEFAULT '{}'
    CHECK (json_valid(briefing) AND json_type(briefing) = 'object'),
  fora_do_escopo INTEGER NOT NULL DEFAULT 0 CHECK (fora_do_escopo IN (0, 1)),
  publicacao_id TEXT REFERENCES publicacoes_area_artista(id) ON DELETE SET NULL,
  arquivo_id TEXT REFERENCES arquivos_area_artista(id) ON DELETE SET NULL,
  prazo_em TEXT,
  entregue_em TEXT,
  criado_por TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cotas_entrega_artista
  ON cotas_entrega_artista (cadastro_artista_id, inicia_em DESC);

CREATE INDEX IF NOT EXISTS idx_entregas_artista_situacao
  ON entregas_artista (cadastro_artista_id, situacao, criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_entregas_artista_cota
  ON entregas_artista (cota_id);
