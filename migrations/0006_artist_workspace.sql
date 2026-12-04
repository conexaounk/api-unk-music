CREATE TABLE IF NOT EXISTS tarefas_area_artista (
  id TEXT PRIMARY KEY NOT NULL,
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  titulo TEXT NOT NULL,
  descricao TEXT,
  situacao TEXT NOT NULL DEFAULT 'pending',
  prioridade TEXT NOT NULL DEFAULT 'medium',
  responsavel TEXT,
  data_limite TEXT,
  posicao REAL NOT NULL DEFAULT 0,
  checklist TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(checklist) AND json_type(checklist) = 'array'),
  criado_por TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marcos_area_artista (
  id TEXT PRIMARY KEY NOT NULL,
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  titulo TEXT NOT NULL,
  fase INTEGER NOT NULL DEFAULT 1,
  concluido INTEGER NOT NULL DEFAULT 0 CHECK (concluido IN (0, 1)),
  concluido_em TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tarefas_artista_cadastro_criacao
  ON tarefas_area_artista (cadastro_artista_id, criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_marcos_artista_cadastro_criacao
  ON marcos_area_artista (cadastro_artista_id, criado_em DESC);
