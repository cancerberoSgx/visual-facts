CREATE TABLE IF NOT EXISTS lists (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  author_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS space_lists (
  space_id INTEGER NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  list_id  INTEGER NOT NULL REFERENCES lists(id)  ON DELETE CASCADE,
  PRIMARY KEY (space_id, list_id)
);

CREATE TABLE IF NOT EXISTS list_concepts (
  list_id    INTEGER NOT NULL REFERENCES lists(id)    ON DELETE CASCADE,
  concept_id INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  PRIMARY KEY (list_id, concept_id)
);

CREATE TABLE IF NOT EXISTS list_edges (
  list_id INTEGER NOT NULL REFERENCES lists(id)         ON DELETE CASCADE,
  edge_id INTEGER NOT NULL REFERENCES concept_edges(id) ON DELETE CASCADE,
  PRIMARY KEY (list_id, edge_id)
);
