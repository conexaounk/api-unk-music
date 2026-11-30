INSERT INTO catalogo_servicos_artistico (
  id, nome, descricao, entregaveis, preco_sugerido, unidade_cobranca,
  ativo, ordem, criado_em, atualizado_em, tipo, ids_requeridos, ids_incluidos
) VALUES
  (
    'a895a86d-26d2-46a9-b15a-6e67921064be',
    'Diagnóstico e Direção Artística',
    'Análise do momento do artista e definição das prioridades para os próximos 90 dias.',
    '["Análise do questionário e dos materiais enviados pelo artista","Análise de um perfil principal de rede social","Uma reunião online de até 60 minutos","Documento objetivo com diagnóstico e plano de prioridades para os próximos 90 dias","Uma rodada de esclarecimentos sobre o documento","Não inclui posicionamento, identidade visual, produção de conteúdo ou prospecção de shows"]',
    300, 'projeto', 1, 1, '2026-10-21 22:43:40.429371+00', '2026-11-30 18:17:49.22169+00',
    'diagnostico', '[]', NULL
  ),
  (
    '19ba3f53-787b-460a-84be-cbae76c389e2',
    'Posicionamento Artístico',
    'Definição da mensagem, dos diferenciais e da apresentação profissional do projeto artístico.',
    '["Uma reunião de alinhamento de até 60 minutos","Documento com mensagem central, diferenciais e público prioritário","Bio curta e bio longa em português","Recomendações para bio, links e destaques do Instagram","Três pilares de conteúdo com exemplos de temas","Uma reunião de apresentação de até 60 minutos","Uma rodada consolidada de ajustes","Não inclui diagnóstico, plano de 90 dias, identidade visual, produção de conteúdo ou booking"]',
    850, 'projeto', 1, 2, '2026-10-21 22:43:40.429371+00', '2026-11-30 18:17:49.22169+00',
    'estrategia', '[]', NULL
  ),
  (
    '2fc63c46-5692-4c93-a78f-e523fcebd682',
    'Atualização Visual (mantém a logo)',
    'Atualização da linguagem visual do projeto, preservando a logo atual.',
    '["Análise da identidade visual e dos materiais atuais","Uma direção visual apresentada para aprovação","Definição ou refinamento de paleta de cores e tipografia","Seleção de texturas e elementos gráficos de apoio","Orientações de uso da logo existente na nova linguagem","Guia visual compacto em PDF","Três modelos de aplicação: post estático, carrossel de até cinco páginas e story","Entrega dos três modelos em formato editável, em ferramenta acordada no início","Duas rodadas consolidadas de ajustes na direção aprovada","Não inclui criação, redesign ou vetorização de logo, posicionamento estratégico ou licenças de terceiros"]',
    1200, 'projeto', 1, 3, '2026-10-22 17:11:48.531282+00', '2026-11-30 18:17:49.22169+00',
    'visual', '[]', NULL
  ),
  (
    '8e8edb14-4956-4994-82e1-e8dc36014dec',
    'Identidade Artística',
    'Construção de um sistema visual alinhado ao posicionamento.',
    '["Direcionamento de posicionamento","Criação ou redesign de logo","Paleta de cores e tipografia","Guia visual compacto","Três modelos de aplicação"]',
    1800, 'projeto', 0, 3, '2026-10-21 22:58:44.859861+00', '2026-11-30 18:17:49.22169+00',
    'principal', '[]', NULL
  ),
  (
    '883e0ea5-c38d-4743-9a5e-c1880be943b1',
    'Identidade Visual (cria a logo)',
    'Criação de um sistema visual completo para o artista, incluindo criação ou redesign de logo.',
    '["Briefing visual com base nos objetivos e materiais do artista","Uma direção visual apresentada para aprovação","Criação ou redesign de uma logo","Versões principal, monocromática e negativa da logo","Paleta de cores e seleção tipográfica","Guia visual compacto em PDF","Três modelos de aplicação: avatar, post e story","Entrega da logo em SVG, PDF e PNG com transparência","Duas rodadas consolidadas de ajustes na direção aprovada","Não inclui posicionamento estratégico, naming, registro de marca ou licenças de fontes pagas"]',
    1800, 'projeto', 1, 4, '2026-10-21 22:43:40.429371+00', '2026-11-30 18:17:49.22169+00',
    'visual', '[]', NULL
  ),
  (
    '0a3b7e41-bc38-4c2f-bae3-3f5b76ac4c53',
    'Conteúdo Mensal para Instagram',
    'Planejamento e criação de 8 conteúdos de feed por mês, seguindo a direção artística e visual já aprovadas.',
    '["Contratação mínima de 3 meses","Planejamento mensal para um perfil de Instagram","Oito conteúdos de feed por mês: peças estáticas e até dois carrosséis","Cada carrossel terá no máximo cinco páginas e contará como um dos oito conteúdos","Uma legenda para cada conteúdo","Uma reunião mensal de até 60 minutos","Uma rodada consolidada de ajustes por conteúdo","Organização do calendário e dos arquivos no portal","Produção a partir de fotos, informações e materiais enviados pelo artista","Entrega dos arquivos para publicação pelo artista","Não inclui stories adicionais, reels, captação, publicação, atendimento de mensagens, tráfego pago ou booking"]',
    950, 'mês', 1, 5, '2026-10-21 22:43:40.429371+00', '2026-11-30 18:17:49.22169+00',
    'recorrente', '[]', NULL
  ),
  (
    'b1000000-0000-4000-8000-000000000001',
    'Pacote Início de Carreira',
    'Diagnóstico do momento do artista seguido da definição de posicionamento, com desconto por contratação conjunta.',
    '["Inclui: Diagnóstico e Direção Artística","Inclui: Posicionamento Artístico","Economia de R$ 160 em relação à contratação avulsa","Entregáveis conforme descrito em cada serviço incluído","Não inclui identidade visual, atualização visual, produção de conteúdo ou booking"]',
    990, 'projeto', 1, 6, '2026-11-30 18:17:49.22169+00', '2026-11-30 18:17:49.22169+00',
    'pacote', '[]', '["a895a86d-26d2-46a9-b15a-6e67921064be","19ba3f53-787b-460a-84be-cbae76c389e2"]'
  ),
  (
    'b1000000-0000-4000-8000-000000000002',
    'Pacote Evolução Artística',
    'Posicionamento e atualização da linguagem visual, para artistas que já têm logo e querem renovar a presença.',
    '["Inclui: Posicionamento Artístico","Inclui: Atualização Visual (mantém a logo)","Economia de R$ 260 em relação à contratação avulsa","Entregáveis conforme descrito em cada serviço incluído","Não inclui criação ou redesign de logo, diagnóstico, produção de conteúdo ou booking"]',
    1790, 'projeto', 1, 7, '2026-11-30 18:17:49.22169+00', '2026-11-30 18:17:49.22169+00',
    'pacote', '[]', '["19ba3f53-787b-460a-84be-cbae76c389e2","2fc63c46-5692-4c93-a78f-e523fcebd682"]'
  ),
  (
    'b1000000-0000-4000-8000-000000000003',
    'Pacote Marca Nova',
    'Posicionamento e criação de identidade visual completa com logo nova, para artistas que estão construindo a marca.',
    '["Inclui: Posicionamento Artístico","Inclui: Identidade Visual (cria a logo)","Economia de R$ 360 em relação à contratação avulsa","Entregáveis conforme descrito em cada serviço incluído","Não inclui diagnóstico, produção de conteúdo, naming, registro de marca ou booking"]',
    2290, 'projeto', 1, 8, '2026-11-30 18:17:49.22169+00', '2026-11-30 18:17:49.22169+00',
    'pacote', '[]', '["19ba3f53-787b-460a-84be-cbae76c389e2","883e0ea5-c38d-4743-9a5e-c1880be943b1"]'
  ),
  (
    'b1000000-0000-4000-8000-000000000004',
    'Pacote Projeto Completo',
    'Do diagnóstico à identidade visual: direção, posicionamento e marca nova em uma única contratação.',
    '["Inclui: Diagnóstico e Direção Artística","Inclui: Posicionamento Artístico","Inclui: Identidade Visual (cria a logo)","Economia de R$ 460 em relação à contratação avulsa","Entregáveis conforme descrito em cada serviço incluído","Não inclui produção de conteúdo, naming, registro de marca ou booking"]',
    2490, 'projeto', 1, 9, '2026-11-30 18:17:49.22169+00', '2026-11-30 18:17:49.22169+00',
    'pacote', '[]', '["a895a86d-26d2-46a9-b15a-6e67921064be","19ba3f53-787b-460a-84be-cbae76c389e2","883e0ea5-c38d-4743-9a5e-c1880be943b1"]'
  )
ON CONFLICT(id) DO UPDATE SET
  nome = excluded.nome,
  descricao = excluded.descricao,
  entregaveis = excluded.entregaveis,
  preco_sugerido = excluded.preco_sugerido,
  unidade_cobranca = excluded.unidade_cobranca,
  ativo = excluded.ativo,
  ordem = excluded.ordem,
  criado_em = excluded.criado_em,
  atualizado_em = excluded.atualizado_em,
  tipo = excluded.tipo,
  ids_requeridos = excluded.ids_requeridos,
  ids_incluidos = excluded.ids_incluidos;
