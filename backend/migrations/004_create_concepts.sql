CREATE TABLE IF NOT EXISTS concepts (
  id         SERIAL PRIMARY KEY,
  space_id   INTEGER NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  type       TEXT NOT NULL DEFAULT 'node',  -- 'node' | 'relationship'
  meta       JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS concepts_space_id_idx      ON concepts(space_id);
CREATE INDEX IF NOT EXISTS concepts_space_type_idx    ON concepts(space_id, type);
CREATE INDEX IF NOT EXISTS concepts_space_name_idx    ON concepts(space_id, name);

CREATE TABLE IF NOT EXISTS concept_edges (
  id              SERIAL PRIMARY KEY,
  space_id        INTEGER NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  source_id       INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  relationship_id INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  target_id       INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  meta            JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS edges_space_id_idx      ON concept_edges(space_id);
CREATE INDEX IF NOT EXISTS edges_source_id_idx     ON concept_edges(source_id);
CREATE INDEX IF NOT EXISTS edges_target_id_idx     ON concept_edges(target_id);
CREATE INDEX IF NOT EXISTS edges_rel_id_idx        ON concept_edges(relationship_id);
