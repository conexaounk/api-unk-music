CREATE TABLE IF NOT EXISTS metricas_crescimento_artista (
  id TEXT PRIMARY KEY NOT NULL,
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  contrato_id TEXT REFERENCES contratos_artistas_unk(id),
  medido_em TEXT NOT NULL,
  instagram_seguidores INTEGER CHECK (instagram_seguidores IS NULL OR instagram_seguidores >= 0),
  instagram_alcance INTEGER CHECK (instagram_alcance IS NULL OR instagram_alcance >= 0),
  instagram_engajamento REAL CHECK (instagram_engajamento IS NULL OR (instagram_engajamento >= 0 AND instagram_engajamento <= 100)),
  spotify_ouvintes_mensais INTEGER CHECK (spotify_ouvintes_mensais IS NULL OR spotify_ouvintes_mensais >= 0),
  spotify_streams INTEGER CHECK (spotify_streams IS NULL OR spotify_streams >= 0),
  youtube_inscritos INTEGER CHECK (youtube_inscritos IS NULL OR youtube_inscritos >= 0),
  observacao TEXT NOT NULL DEFAULT '',
  criado_por TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_metricas_crescimento_artista_data
  ON metricas_crescimento_artista (cadastro_artista_id, medido_em DESC);

CREATE INDEX IF NOT EXISTS idx_metricas_crescimento_contrato
  ON metricas_crescimento_artista (contrato_id, medido_em DESC);
