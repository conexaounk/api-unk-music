CREATE TABLE IF NOT EXISTS notificacoes_servico_artistico (
  id TEXT PRIMARY KEY NOT NULL,
  usuario_destinatario_id TEXT NOT NULL,
  solicitacao_id TEXT REFERENCES solicitacoes_servico_artistico(id),
  projeto_id TEXT REFERENCES projetos_servico_artistico(id),
  tipo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  lida_em TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auditoria_dossies_artistas_unk (
  id INTEGER PRIMARY KEY,
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  contrato_id TEXT REFERENCES contratos_artistas_unk(id),
  ator_id TEXT NOT NULL,
  acao TEXT NOT NULL,
  detalhes TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(detalhes)),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_solicitacoes_cadastro_origem_unique
  ON solicitacoes_servico_artistico (cadastro_origem_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_propostas_solicitacao_versao_unique
  ON propostas_servico_artistico (solicitacao_id, versao);

CREATE INDEX IF NOT EXISTS idx_notificacoes_usuario_criado
  ON notificacoes_servico_artistico (usuario_destinatario_id, criado_em DESC);

CREATE INDEX IF NOT EXISTS idx_auditoria_dossie_cadastro_criado
  ON auditoria_dossies_artistas_unk (cadastro_artista_id, criado_em DESC);
