ALTER TABLE catalogo_servicos_artistico
  ADD COLUMN tipo TEXT NOT NULL DEFAULT 'principal';

ALTER TABLE catalogo_servicos_artistico
  ADD COLUMN ids_requeridos TEXT NOT NULL DEFAULT '[]'
    CHECK (
      CASE
        WHEN json_valid(ids_requeridos) THEN json_type(ids_requeridos) = 'array'
        ELSE 0
      END
    );

ALTER TABLE catalogo_servicos_artistico
  ADD COLUMN ids_incluidos TEXT
    CHECK (
      ids_incluidos IS NULL OR
      CASE
        WHEN json_valid(ids_incluidos) THEN json_type(ids_incluidos) = 'array'
        ELSE 0
      END
    );
