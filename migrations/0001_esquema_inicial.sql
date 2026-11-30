PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE IF NOT EXISTS eventos_admin (
  valor_cache REAL,
  cidade TEXT,
  taxa_comissao REAL,
  tipo_contrato TEXT,
  criado_em TEXT,
  papel_criador TEXT,
  descricao TEXT,
  dj_id TEXT,
  data_evento TEXT NOT NULL,
  nome_evento TEXT NOT NULL,
  horario_evento TEXT,
  tipo_evento TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  localizacao TEXT,
  pago_em TEXT,
  metodo_pagamento TEXT,
  url_comprovante_pagamento TEXT,
  situacao_pagamento TEXT,
  produtor_id TEXT,
  situacao TEXT,
  titulo TEXT NOT NULL,
  atualizado_em TEXT,
  usuario_id TEXT NOT NULL,
  local TEXT
);
CREATE TABLE IF NOT EXISTS itens_agenda (
  categoria TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  data TEXT,
  descricao TEXT,
  dj_id TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  situacao TEXT,
  titulo TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usuario_id TEXT
);
CREATE TABLE IF NOT EXISTS cadastros_artistas (
  respostas TEXT CHECK (respostas IS NULL OR json_valid(respostas)),
  nome_artista TEXT NOT NULL,
  usuario_artista_id TEXT,
  consentimento_em TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  criado_por TEXT NOT NULL,
  expira_em TEXT,
  genero TEXT NOT NULL,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  notas_internas TEXT,
  nome_logo TEXT,
  caminho_logo TEXT,
  versao_questionario REAL,
  situacao TEXT,
  enviado_em TEXT,
  hash_token TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  area_liberada_em TEXT
);
CREATE TABLE IF NOT EXISTS decisoes_area_artista (
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  observacao TEXT,
  titulo TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS comentarios_arquivos_artista (
  autor_id TEXT,
  nome_autor TEXT,
  conteudo TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  arquivo_id TEXT NOT NULL REFERENCES arquivos_area_artista(id),
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6))))
);
CREATE TABLE IF NOT EXISTS arquivos_area_artista (
  aprovacao TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  criado_por TEXT,
  pasta TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  nome TEXT NOT NULL,
  tamanho REAL,
  caminho_armazenamento TEXT,
  tipo TEXT,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  versao REAL
);
CREATE TABLE IF NOT EXISTS publicacoes_area_artista (
  usuario_acesso TEXT,
  senha_acesso TEXT,
  aprovado_em TEXT,
  feedback_artista TEXT,
  legenda TEXT,
  canal TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  descricao TEXT,
  marcadores TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  link TEXT,
  url_midia TEXT,
  agendado_para TEXT,
  roteiro TEXT,
  situacao TEXT,
  titulo TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS itens_calendario_servico_artistico (
  legenda TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  horario_evento TEXT,
  formato TEXT,
  orientacoes TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  pontos_chave TEXT CHECK (pontos_chave IS NULL OR json_valid(pontos_chave)),
  tipo TEXT,
  proximos_passos TEXT CHECK (proximos_passos IS NULL OR json_valid(proximos_passos)),
  objetivo TEXT,
  local TEXT,
  projeto_id TEXT NOT NULL REFERENCES projetos_servico_artistico(id),
  data_sugerida TEXT,
  resumo TEXT,
  tema TEXT,
  titulo TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS catalogo_servicos_artistico (
  ativo INTEGER CHECK (ativo IS NULL OR ativo IN (0, 1)),
  unidade_cobranca TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  entregaveis TEXT CHECK (entregaveis IS NULL OR json_valid(entregaveis)),
  descricao TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  nome TEXT NOT NULL,
  ordem REAL,
  preco_sugerido REAL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS faixas_investimento_artistico (
  ativo INTEGER CHECK (ativo IS NULL OR ativo IN (0, 1)),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  rotulo TEXT NOT NULL,
  ordem REAL
);
CREATE TABLE IF NOT EXISTS projetos_servico_artistico (
  valor_acordado REAL,
  usuario_artista_id TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  proposta_id TEXT NOT NULL UNIQUE REFERENCES propostas_servico_artistico(id),
  solicitacao_id TEXT NOT NULL REFERENCES solicitacoes_servico_artistico(id),
  escopo TEXT CHECK (escopo IS NULL OR json_valid(escopo)),
  data_inicio TEXT,
  situacao TEXT,
  titulo TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS propostas_servico_artistico (
  aceito_em TEXT,
  nome_aceite TEXT,
  comentario_artista TEXT,
  selecao_artista TEXT CHECK (selecao_artista IS NULL OR json_valid(selecao_artista)),
  selecao_artista_salva_em TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  criado_por TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  token_privado TEXT,
  solicitacao_id TEXT NOT NULL REFERENCES solicitacoes_servico_artistico(id),
  respondido_em TEXT,
  respondido_por_usuario TEXT,
  escopo TEXT CHECK (escopo IS NULL OR json_valid(escopo)),
  enviado_em TEXT,
  situacao TEXT,
  titulo TEXT NOT NULL,
  valor_total REAL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  valido_ate TEXT,
  versao REAL
);
CREATE TABLE IF NOT EXISTS solicitacoes_servico_artistico (
  nome_artista TEXT NOT NULL,
  usuario_artista_id TEXT,
  anexos TEXT CHECK (anexos IS NULL OR json_valid(anexos)),
  cidade_estado TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  email TEXT NOT NULL,
  nome_completo TEXT NOT NULL,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  dados_identidade TEXT CHECK (dados_identidade IS NULL OR json_valid(dados_identidade)),
  notas_internas TEXT,
  links TEXT CHECK (links IS NULL OR json_valid(links)),
  necessidades TEXT CHECK (necessidades IS NULL OR json_valid(necessidades)),
  proxima_etapa TEXT,
  objetivos TEXT CHECK (objetivos IS NULL OR json_valid(objetivos)),
  privacidade_confirmada INTEGER CHECK (privacidade_confirmada IS NULL OR privacidade_confirmada IN (0, 1)),
  dados_projeto TEXT CHECK (dados_projeto IS NULL OR json_valid(dados_projeto)),
  cadastro_origem_id TEXT REFERENCES cadastros_artistas(id),
  situacao TEXT,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  site TEXT,
  whatsapp TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS configuracoes_empresa (
  endereco TEXT,
  conta_bancaria TEXT,
  nome_banco TEXT,
  cidade TEXT,
  cnpj TEXT,
  nome_empresa TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  taxa_comissao_padrao REAL,
  email TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  url_instagram TEXT,
  url_logo TEXT,
  telefone TEXT,
  chave_pix TEXT,
  estado TEXT,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  site TEXT,
  numero_whatsapp TEXT
);
CREATE TABLE IF NOT EXISTS midias_dj (
  categoria TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  descricao TEXT,
  dj_id TEXT NOT NULL,
  nome_arquivo TEXT NOT NULL,
  tamanho_arquivo REAL,
  tipo_arquivo TEXT NOT NULL,
  url_arquivo TEXT NOT NULL,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS djs (
  nome_artista TEXT,
  usuario_autenticacao_id TEXT,
  url_avatar TEXT,
  url_imagem_fundo TEXT,
  preco_base REAL,
  data_nascimento TEXT,
  url_identidade_visual TEXT,
  cpf TEXT,
  criado_em TEXT,
  email TEXT NOT NULL,
  nome_completo TEXT NOT NULL,
  genero TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  url_instagram TEXT,
  esta_ativo INTEGER CHECK (esta_ativo IS NULL OR esta_ativo IN (0, 1)),
  localizacao TEXT,
  chave_pix TEXT,
  url_portfolio TEXT,
  url_soundcloud TEXT,
  url_tiktok TEXT,
  unkash_ativo INTEGER CHECK (unkash_ativo IS NULL OR unkash_ativo IN (0, 1)),
  atualizado_em TEXT,
  identidade_visual TEXT CHECK (identidade_visual IS NULL OR json_valid(identidade_visual)),
  whatsapp TEXT,
  url_youtube TEXT
);
CREATE TABLE IF NOT EXISTS eventos_djs (
  valor_cache REAL,
  criado_em TEXT,
  dj_id TEXT NOT NULL REFERENCES djs(id),
  evento_id TEXT NOT NULL REFERENCES eventos_admin(id),
  taxa REAL,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  pagamento_aprovado_em TEXT,
  metodo_pagamento TEXT,
  url_recibo_pagamento TEXT,
  situacao_pagamento TEXT,
  pagamento_enviado_em TEXT,
  perfil_produtor_id TEXT REFERENCES perfis(id),
  atualizado_em TEXT
);
CREATE TABLE IF NOT EXISTS configuracoes_audio_login (
  duracao_audio REAL,
  url_audio TEXT NOT NULL,
  compositor TEXT,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  esta_ativo INTEGER CHECK (esta_ativo IS NULL OR esta_ativo IN (0, 1)),
  perfil_id TEXT REFERENCES perfis(id),
  nome_musica TEXT,
  fim_corte REAL,
  inicio_corte REAL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  volume REAL
);
CREATE TABLE IF NOT EXISTS produtores (
  numero_conta TEXT,
  endereco TEXT,
  notas_administrativas TEXT,
  agencia TEXT,
  url_avatar TEXT,
  conta_bancaria TEXT,
  nome_banco TEXT,
  cep TEXT,
  cidade TEXT NOT NULL,
  cnpj TEXT,
  telefone_comercial TEXT,
  nome_empresa TEXT NOT NULL,
  pessoa_contato TEXT NOT NULL,
  telefone_contato TEXT,
  criado_em TEXT,
  taxa_comissao_padrao REAL,
  email TEXT,
  nome_fantasia TEXT NOT NULL,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  url_logo TEXT,
  nome_responsavel TEXT,
  perfil_id TEXT NOT NULL,
  avaliacao REAL,
  estado TEXT NOT NULL,
  unk_pix TEXT,
  atualizado_em TEXT,
  site TEXT
);
CREATE TABLE IF NOT EXISTS perfis (
  tema_aparencia TEXT CHECK (tema_aparencia IS NULL OR json_valid(tema_aparencia)),
  cadastro_artista_id TEXT REFERENCES cadastros_artistas(id),
  nome_artista TEXT,
  emoji_avatar TEXT,
  url_avatar TEXT,
  cor_fundo TEXT,
  url_fundo TEXT,
  preco_base REAL,
  biografia TEXT,
  data_nascimento TEXT,
  cpf TEXT,
  criado_em TEXT,
  email TEXT NOT NULL,
  nome_completo TEXT NOT NULL,
  genero TEXT,
  metas TEXT,
  id TEXT PRIMARY KEY NOT NULL,
  url_instagram TEXT,
  url_instagram_unk TEXT,
  e_administrador INTEGER CHECK (e_administrador IS NULL OR e_administrador IN (0, 1)),
  localizacao TEXT,
  telefone TEXT,
  chave_pix TEXT,
  url_portfolio TEXT,
  inicio_programa TEXT,
  requisitos_rider TEXT,
  papel TEXT,
  url_soundcloud TEXT,
  situacao TEXT,
  cor_texto TEXT,
  url_tiktok TEXT,
  atualizado_em TEXT,
  url_video1 TEXT,
  whatsapp TEXT,
  url_youtube TEXT
);
CREATE TABLE IF NOT EXISTS links_midias_compartilhadas (
  quantidade_acessos REAL,
  criado_em TEXT,
  duracao_dias_texto TEXT,
  dj_id TEXT NOT NULL,
  duracao_dias REAL,
  expira_em TEXT NOT NULL,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  ultimo_acesso_em TEXT,
  hash_senha TEXT NOT NULL,
  falhas_pin REAL,
  inicio_janela_pin TEXT,
  senha_texto_plano TEXT,
  slug_publico TEXT,
  enviado_para TEXT,
  token_compartilhamento TEXT,
  atualizado_em TEXT,
  usuario_id TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS contratos_artistas_unk (
  usuario_artista_id TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  criado_por TEXT NOT NULL,
  termina_em TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  cadastro_artista_id TEXT NOT NULL REFERENCES cadastros_artistas(id),
  tipo TEXT,
  modulos TEXT NOT NULL CHECK (modulos IS NULL OR json_valid(modulos)),
  valor_pago REAL NOT NULL,
  pago_em TEXT NOT NULL,
  metodo_pagamento TEXT NOT NULL,
  referencia_pagamento TEXT NOT NULL,
  projeto_id TEXT NOT NULL UNIQUE REFERENCES projetos_servico_artistico(id),
  proposta_id TEXT NOT NULL UNIQUE REFERENCES propostas_servico_artistico(id),
  proposta_referencia TEXT NOT NULL CHECK (proposta_referencia IS NULL OR json_valid(proposta_referencia)),
  inicia_em TEXT NOT NULL,
  situacao TEXT,
  valor_total REAL NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS dossies_artistas_unk (
  documento TEXT CHECK (documento IS NULL OR json_valid(documento)),
  cadastro_artista_id TEXT PRIMARY KEY NOT NULL REFERENCES cadastros_artistas(id),
  publicado_em TEXT,
  documento_publicado TEXT CHECK (documento_publicado IS NULL OR json_valid(documento_publicado)),
  revisao REAL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_por TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS projetos_usuarios (
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  descricao TEXT,
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  progresso REAL,
  compartilhado_com_administrador INTEGER CHECK (compartilhado_com_administrador IS NULL OR compartilhado_com_administrador IN (0, 1)),
  situacao TEXT,
  tema TEXT,
  titulo TEXT NOT NULL,
  atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usuario_id TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS administradores_cadastros_artistas (
  usuario_id TEXT PRIMARY KEY NOT NULL
);
CREATE TABLE IF NOT EXISTS frases_boas_vindas (
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1,1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6)))),
  frases TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cadastros_artistas_hash_token ON cadastros_artistas (hash_token);
CREATE INDEX IF NOT EXISTS idx_cadastros_artistas_situacao ON cadastros_artistas (situacao);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_cadastro_origem ON solicitacoes_servico_artistico (cadastro_origem_id);
CREATE INDEX IF NOT EXISTS idx_propostas_solicitacao ON propostas_servico_artistico (solicitacao_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_propostas_token_privado ON propostas_servico_artistico (token_privado);
CREATE INDEX IF NOT EXISTS idx_projetos_solicitacao ON projetos_servico_artistico (solicitacao_id);
CREATE INDEX IF NOT EXISTS idx_calendario_projeto_data ON itens_calendario_servico_artistico (projeto_id, data_sugerida);
CREATE INDEX IF NOT EXISTS idx_decisoes_cadastro ON decisoes_area_artista (cadastro_artista_id);
CREATE INDEX IF NOT EXISTS idx_arquivos_cadastro ON arquivos_area_artista (cadastro_artista_id);
CREATE INDEX IF NOT EXISTS idx_comentarios_arquivo ON comentarios_arquivos_artista (arquivo_id);
CREATE INDEX IF NOT EXISTS idx_publicacoes_cadastro ON publicacoes_area_artista (cadastro_artista_id);
CREATE INDEX IF NOT EXISTS idx_itens_agenda_usuario_data ON itens_agenda (usuario_id, data);
CREATE INDEX IF NOT EXISTS idx_eventos_admin_usuario_data ON eventos_admin (usuario_id, data_evento);
CREATE INDEX IF NOT EXISTS idx_eventos_djs_dj ON eventos_djs (dj_id);
CREATE INDEX IF NOT EXISTS idx_eventos_djs_evento ON eventos_djs (evento_id);
CREATE INDEX IF NOT EXISTS idx_midias_dj_dj ON midias_dj (dj_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_links_midias_token ON links_midias_compartilhadas (token_compartilhamento);
CREATE INDEX IF NOT EXISTS idx_projetos_usuarios_usuario ON projetos_usuarios (usuario_id);
CREATE INDEX IF NOT EXISTS idx_produtores_perfil ON produtores (perfil_id);
