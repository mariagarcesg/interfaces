-- Paletas de colores de la materia. Solo una puede estar activa (la que usa el sitio).
CREATE TABLE palettes (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(60)  NOT NULL,
    colors     JSONB        NOT NULL,
    is_active  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Nombre único sin distinguir mayúsculas/minúsculas.
CREATE UNIQUE INDEX palettes_name_lower_idx ON palettes (LOWER(name));
-- Como máximo una paleta activa.
CREATE UNIQUE INDEX palettes_single_active_idx ON palettes (is_active) WHERE is_active;
