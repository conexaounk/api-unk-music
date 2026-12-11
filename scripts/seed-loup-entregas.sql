-- Seed do projeto LouP: cota de 8 entregas em 90 dias + 8 briefings do plano de conteúdo.
-- Origem: dossiê do LouP (intake 65b6f0ae-a655-4ad6-8e9e-4d2142dd9125). Ciclo D1 = 26/10/2026, D90 = 23/01/2027; entregas a partir de D8 (02/11/2026).
-- Rodar uma vez:  wrangler d1 execute unk-music --remote --file scripts/seed-loup-entregas.sql
-- Idempotente (ids fixos + INSERT OR IGNORE). Se o cadastro não existir, nada é inserido.
-- contrato_id usa o contrato mais recente do artista; fica NULL se ainda não houver contrato.

INSERT OR IGNORE INTO cotas_entrega_artista
  (id, cadastro_artista_id, contrato_id, tipo, rotulo, quantidade, periodo, inicia_em, termina_em, inicio_entregas_em, observacao, criado_por)
SELECT '27835f3d-8de5-57ee-8d72-81b2bc8e4997', c.id,
  (SELECT k.id FROM contratos_artistas_unk k WHERE k.cadastro_artista_id = c.id ORDER BY k.criado_em DESC LIMIT 1),
  'conteudo', 'Entregas de conteúdo (90 dias)', 8, 'total', '2026-10-26', '2027-01-23', '2026-11-02', 'Distribuição conforme preferência do artista. Stories e conteúdos para a Matilha podem integrar as 8 entregas (dossiê).', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125';

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT '8295591c-0a5f-5420-a814-22f0b5547602', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Quem é LouP', 'reel', 'briefing', '{"ordem": 1, "pilar": "posicionamento", "formato": "Reel de 25–35 s no Instagram e TikTok. \"Você vê o drop. Agora vai acompanhar como ele nasce.\"", "objetivo": "Apresentar a proposta com trecho sonoro e fixar no perfil. \"Siga para acompanhar o primeiro capítulo.\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT 'afe30ee6-bb6b-5c02-b2c4-e08814f0b7fd', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Uma decisão sua', 'carrossel', 'briefing', '{"ordem": 2, "pilar": "conexão", "formato": "Carrossel de 5 telas. \"Uma decisão minha mudou o jeito de construir um set.\"", "objetivo": "Explicar uma decisão verdadeira e sua consequência. \"Que momento fez você se conectar com o Offbeat?\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT '3dee0ca1-6f63-5754-a276-bcd3bac14ca1', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Criação de uma ideia', 'reel', 'briefing', '{"ordem": 3, "pilar": "crescimento", "formato": "Reel e Short de 20–30 s. \"Essa parte começou com um som quase imperceptível.\"", "objetivo": "Mostrar a camada isolada e o trecho final. \"Envie para quem gosta de descobrir o que existe dentro da música.\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT '02fda533-ffea-55ca-9e84-f3d3098fb2b4', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Escolha da Matilha', 'reel', 'briefing', '{"ordem": 4, "pilar": "conexão", "formato": "Reel curto e enquete nos Stories. \"Duas aberturas. Qual você quer ouvir no próximo teste?\"", "objetivo": "Abrir uma escolha real e informar a data da devolutiva. \"Vote A ou B nos Stories.\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT '7e2eb27d-20c7-5c56-8841-18049a9ff27d', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Resultado da escolha', 'reel', 'briefing', '{"ordem": 5, "pilar": "posicionamento", "formato": "Reel de 30 s. \"Vocês escolheram. Foi assim que eu usei a ideia.\"", "objetivo": "Mostrar a aplicação, avisando se foi ensaio. \"Entre na Matilha para ouvir a próxima prévia.\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT 'f82d76a5-85a3-5597-bfac-1a3fda497777', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Reação da pista', 'reel', 'briefing', '{"ordem": 6, "pilar": "crescimento", "formato": "Reel e Short de 15–25 s. \"Repara na reação depois dessa transição.\"", "objetivo": "Momento real, com evento, cidade e contexto; collab quando fizer sentido. \"Envie para quem estava nessa pista com você.\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT '6069580e-ea7c-529d-92a5-c7c7e7ebb4ad', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Memória de um fã', 'carrossel', 'briefing', '{"ordem": 7, "pilar": "conexão", "formato": "Carrossel com fotos e relato autorizado. \"Eu estava na cabine. Essa é a história de quem estava na pista.\"", "objetivo": "Dar protagonismo ao público com palavras reais. \"Que lembrança dessa pista ficou com você?\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

INSERT OR IGNORE INTO entregas_artista
  (id, cadastro_artista_id, cota_id, titulo, formato, situacao, briefing, criado_por)
SELECT 'c0fd0e18-7473-5b7a-9ffb-008527c15da0', c.id, '27835f3d-8de5-57ee-8d72-81b2bc8e4997', 'Entrega completa', 'video', 'briefing', '{"ordem": 8, "pilar": "posicionamento", "formato": "Teaser e set no YouTube ou SoundCloud. \"A ideia que você viu nascer está dentro deste set.\"", "objetivo": "Fechar o ciclo e apresentar o produto artístico, conferindo repertório e direitos de uso. \"Ouça o set completo pelo link do perfil.\"", "origem": "dossie"}', c.criado_por
FROM cadastros_artistas c WHERE c.id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125'
  AND EXISTS (SELECT 1 FROM cotas_entrega_artista WHERE id = '27835f3d-8de5-57ee-8d72-81b2bc8e4997');

SELECT (SELECT COUNT(*) FROM cotas_entrega_artista WHERE cadastro_artista_id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125') AS cotas,
       (SELECT COUNT(*) FROM entregas_artista WHERE cadastro_artista_id = '65b6f0ae-a655-4ad6-8e9e-4d2142dd9125') AS entregas;
