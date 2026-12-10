CREATE TABLE IF NOT EXISTS projetos_criativos_artista (
  id TEXT PRIMARY KEY NOT NULL,
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  criado_por TEXT NOT NULL,
  titulo TEXT NOT NULL CHECK (length(titulo) BETWEEN 2 AND 140),
  tipo TEXT NOT NULL CHECK (tipo IN ('estrategia', 'redes_sociais', 'artes', 'escopo', 'outro')),
  contexto TEXT NOT NULL DEFAULT '',
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projetos_criativos_mensagens (
  id TEXT PRIMARY KEY NOT NULL,
  projeto_id TEXT NOT NULL REFERENCES projetos_criativos_artista(id) ON DELETE CASCADE,
  papel TEXT NOT NULL CHECK (papel IN ('user', 'assistant')),
  conteudo TEXT NOT NULL CHECK (length(conteudo) BETWEEN 1 AND 24000),
  criado_por TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_projetos_criativos_atualizado
  ON projetos_criativos_artista (atualizado_em DESC);

CREATE INDEX IF NOT EXISTS idx_projetos_criativos_artista
  ON projetos_criativos_artista (cadastro_artista_id, atualizado_em DESC);

CREATE INDEX IF NOT EXISTS idx_projetos_criativos_mensagens
  ON projetos_criativos_mensagens (projeto_id, criado_em ASC);
