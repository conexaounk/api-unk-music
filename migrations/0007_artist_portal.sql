ALTER TABLE publicacoes_area_artista
  ADD COLUMN visivel_portal INTEGER NOT NULL DEFAULT 0
  CHECK (visivel_portal IN (0, 1));

ALTER TABLE itens_agenda
  ADD COLUMN cadastro_artista_id TEXT REFERENCES cadastros_artistas(id);

UPDATE itens_agenda
   SET cadastro_artista_id = (
     SELECT MIN(c.id)
       FROM cadastros_artistas c
      WHERE c.usuario_artista_id = itens_agenda.usuario_id
   )
 WHERE cadastro_artista_id IS NULL
   AND usuario_id IS NOT NULL
   AND 1 = (
     SELECT COUNT(*)
       FROM cadastros_artistas c
      WHERE c.usuario_artista_id = itens_agenda.usuario_id
   );

CREATE INDEX IF NOT EXISTS idx_publicacoes_portal_visiveis
  ON publicacoes_area_artista (cadastro_artista_id, visivel_portal, situacao);

CREATE INDEX IF NOT EXISTS idx_itens_agenda_cadastro_data
  ON itens_agenda (cadastro_artista_id, data);
