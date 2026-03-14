import { db } from '../db';

export interface Concept {
  id: number;
  space_id: number;
  author_id: number | null;
  name: string;
  description: string;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface ConceptEdgeView {
  id: number;
  author_id: number | null;
  source_id: number;
  source_name: string;
  relationship_id: number;
  relationship_name: string;
  target_id: number;
  target_name: string;
  description: string;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
}

const VALID_SORT_COLS: Record<string, string> = {
  name: 'name',
  created_at: 'created_at',
};

const EDGE_VIEW_SELECT = `
  SELECT ce.id, ce.author_id, ce.description, ce.meta, ce.created_at,
         ce.source_id,       cs.name AS source_name,
         ce.relationship_id, cr.name AS relationship_name,
         ce.target_id,       ct.name AS target_name
  FROM concept_edges ce
  JOIN concepts cs ON cs.id = ce.source_id
  JOIN concepts cr ON cr.id = ce.relationship_id
  JOIN concepts ct ON ct.id = ce.target_id`;

export async function listConcepts(
  spaceId: number,
  params: { q?: string; limit: number; offset: number; orderBy?: string; order?: string },
): Promise<Paginated<Concept>> {
  const col = VALID_SORT_COLS[params.orderBy ?? ''] ?? 'created_at';
  const dir = params.order === 'asc' ? 'ASC' : 'DESC';

  const vals: unknown[] = [spaceId];
  const conds = ['space_id = $1'];

  if (params.q) { vals.push(`%${params.q}%`); conds.push(`name ILIKE $${vals.length}`); }

  const where = `WHERE ${conds.join(' AND ')}`;

  const { rows: [{ count }] } = await db.query<{ count: string }>(
    `SELECT COUNT(*) FROM concepts ${where}`, vals,
  );
  const { rows } = await db.query<Concept>(
    `SELECT * FROM concepts ${where} ORDER BY ${col} ${dir} LIMIT $${vals.length + 1} OFFSET $${vals.length + 2}`,
    [...vals, params.limit, params.offset],
  );
  return { items: rows, total: Number(count) };
}

export async function getConceptById(id: number, spaceId: number): Promise<Concept | null> {
  const { rows } = await db.query<Concept>(
    'SELECT * FROM concepts WHERE id = $1 AND space_id = $2', [id, spaceId],
  );
  return rows[0] ?? null;
}

export async function createConcept(
  spaceId: number, authorId: number, name: string, description = '', meta: Record<string, unknown> = {},
): Promise<Concept> {
  const { rows: [c] } = await db.query<Concept>(
    'INSERT INTO concepts (space_id, author_id, name, description, meta) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [spaceId, authorId, name, description, JSON.stringify(meta)],
  );
  return c;
}

export async function updateConcept(
  id: number, spaceId: number, updates: { name?: string; description?: string; meta?: Record<string, unknown> },
): Promise<Concept | null> {
  const { rows: [c] } = await db.query<Concept>(
    `UPDATE concepts
     SET name        = COALESCE($1, name),
         description = COALESCE($2, description),
         meta        = COALESCE($3, meta)
     WHERE id = $4 AND space_id = $5
     RETURNING *`,
    [updates.name ?? null, updates.description ?? null, updates.meta ? JSON.stringify(updates.meta) : null, id, spaceId],
  );
  return c ?? null;
}

export async function deleteConcept(id: number, spaceId: number): Promise<boolean> {
  const { rowCount } = await db.query(
    'DELETE FROM concepts WHERE id = $1 AND space_id = $2', [id, spaceId],
  );
  return (rowCount ?? 0) > 0;
}

export async function listEdges(
  spaceId: number, params: { limit: number; offset: number },
): Promise<Paginated<ConceptEdgeView>> {
  const { rows: [{ count }] } = await db.query<{ count: string }>(
    'SELECT COUNT(*) FROM concept_edges WHERE space_id = $1', [spaceId],
  );
  const { rows } = await db.query<ConceptEdgeView>(
    `${EDGE_VIEW_SELECT} WHERE ce.space_id = $1 ORDER BY ce.created_at DESC LIMIT $2 OFFSET $3`,
    [spaceId, params.limit, params.offset],
  );
  return { items: rows, total: Number(count) };
}

export async function getEdgeById(id: number, spaceId: number): Promise<ConceptEdgeView | null> {
  const { rows } = await db.query<ConceptEdgeView>(
    `${EDGE_VIEW_SELECT} WHERE ce.id = $1 AND ce.space_id = $2`, [id, spaceId],
  );
  return rows[0] ?? null;
}

export async function createEdge(
  spaceId: number,
  authorId: number,
  sourceId: number,
  relationshipId: number,
  targetId: number,
  description = '',
  meta: Record<string, unknown> = {},
): Promise<ConceptEdgeView> {
  const { rows: [{ id }] } = await db.query<{ id: number }>(
    `INSERT INTO concept_edges (space_id, author_id, source_id, relationship_id, target_id, description, meta)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [spaceId, authorId, sourceId, relationshipId, targetId, description, JSON.stringify(meta)],
  );
  const { rows: [view] } = await db.query<ConceptEdgeView>(
    `${EDGE_VIEW_SELECT} WHERE ce.id = $1`, [id],
  );
  return view;
}

export async function updateEdge(
  id: number,
  spaceId: number,
  updates: { sourceId?: number; relationshipId?: number; targetId?: number; description?: string },
): Promise<ConceptEdgeView | null> {
  const { rows: [edge] } = await db.query<{ id: number }>(
    `UPDATE concept_edges
     SET source_id       = COALESCE($1, source_id),
         relationship_id = COALESCE($2, relationship_id),
         target_id       = COALESCE($3, target_id),
         description     = COALESCE($4, description)
     WHERE id = $5 AND space_id = $6
     RETURNING id`,
    [updates.sourceId ?? null, updates.relationshipId ?? null, updates.targetId ?? null, updates.description ?? null, id, spaceId],
  );
  if (!edge) return null;
  const { rows: [view] } = await db.query<ConceptEdgeView>(
    `${EDGE_VIEW_SELECT} WHERE ce.id = $1`, [edge.id],
  );
  return view;
}

export async function deleteEdge(id: number, spaceId: number): Promise<boolean> {
  const { rowCount } = await db.query(
    'DELETE FROM concept_edges WHERE id = $1 AND space_id = $2', [id, spaceId],
  );
  return (rowCount ?? 0) > 0;
}
