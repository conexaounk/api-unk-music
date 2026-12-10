ALTER TABLE perfis ADD COLUMN permissoes TEXT NOT NULL DEFAULT '{}';
ALTER TABLE produtores ADD COLUMN chave_pix TEXT;

CREATE TABLE IF NOT EXISTS administradores (
  id TEXT PRIMARY KEY NOT NULL,
  pode_gerenciar_usuarios INTEGER NOT NULL DEFAULT 0 CHECK (pode_gerenciar_usuarios IN (0, 1)),
  pode_gerenciar_financas INTEGER NOT NULL DEFAULT 0 CHECK (pode_gerenciar_financas IN (0, 1)),
  permissoes TEXT CHECK (permissoes IS NULL OR json_valid(permissoes)),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS papeis_usuarios (
  id TEXT PRIMARY KEY NOT NULL,
  usuario_id TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('admin', 'produtor', 'dj', 'usuario', 'artista')),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_papeis_usuario_papel ON papeis_usuarios(usuario_id, papel);
CREATE INDEX IF NOT EXISTS idx_papeis_usuario ON papeis_usuarios(usuario_id);
CREATE INDEX IF NOT EXISTS idx_perfis_papel ON perfis(papel);
CREATE INDEX IF NOT EXISTS idx_perfis_email ON perfis(email);
CREATE INDEX IF NOT EXISTS idx_djs_ativo ON djs(esta_ativo);
CREATE INDEX IF NOT EXISTS idx_djs_usuario_auth ON djs(usuario_autenticacao_id);
CREATE INDEX IF NOT EXISTS idx_produtores_cidade ON produtores(cidade);
