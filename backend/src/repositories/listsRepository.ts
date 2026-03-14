import { db } from '../db';
import type { Concept, ConceptEdgeView } from './conceptsRepository';

export interface List {
  id: number;
  name: string;
  description: string;
  author_id: number | null;
  meta: Record<string, unknown>;
  created_at: string;
}

/** Lists attached to a space */
export async function listLists(spaceId: number): Promise<List[]> {
  const { rows } = await db.query<List>(
    `SELECT l.* FROM lists l
     JOIN space_lists sl ON sl.list_id = l.id
     WHERE sl.space_id = $1
     ORDER BY l.created_at DESC`,
    [spaceId],
  );
  return rows;
}

/** Verify a list belongs to a given space, returning the list or null */
export async function getListInSpace(listId: number, spaceId: number): Promise<List | null> {
  const { rows } = await db.query<List>(
    `SELECT l.* FROM lists l
     JOIN space_lists sl ON sl.list_id = l.id
     WHERE l.id = $1 AND sl.space_id = $2`,
    [listId, spaceId],
  );
  return rows[0] ?? null;
}

/** Create a list and attach it to a space in one transaction */
export async function createList(
  spaceId: number,
  authorId: number,
  name: string,
  description = '',
  meta: Record<string, unknown> = {},
): Promise<List> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows: [list] } = await client.query<List>(
      'INSERT INTO lists (name, description, author_id, meta) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, description, authorId, JSON.stringify(meta)],
    );
    await client.query(
      'INSERT INTO space_lists (space_id, list_id) VALUES ($1, $2)',
      [spaceId, list.id],
    );
    await client.query('COMMIT');
    return list;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateList(
  listId: number,
  updates: { name?: string; description?: string },
): Promise<List | null> {
  const { rows: [list] } = await db.query<List>(
    `UPDATE lists
     SET name        = COALESCE($1, name),
         description = COALESCE($2, description)
     WHERE id = $3 RETURNING *`,
    [updates.name ?? null, updates.description ?? null, listId],
  );
  return list ?? null;
}

/**
 * Remove a list from a space. If the list has no remaining spaces after removal,
 * delete the list entirely.
 */
export async function removeListFromSpace(listId: number, spaceId: number): Promise<boolean> {
  const { rowCount } = await db.query(
    'DELETE FROM space_lists WHERE list_id = $1 AND space_id = $2',
    [listId, spaceId],
  );
  if ((rowCount ?? 0) === 0) return false;

  // Clean up if list is orphaned
  const { rows: [{ count }] } = await db.query<{ count: string }>(
    'SELECT COUNT(*) FROM space_lists WHERE list_id = $1',
    [listId],
  );
  if (Number(count) === 0) {
    await db.query('DELETE FROM lists WHERE id = $1', [listId]);
  }
  return true;
}

// ── Concepts in a list ────────────────────────────────────────────────────────

export async function getListConcepts(listId: number): Promise<Concept[]> {
  const { rows } = await db.query<Concept>(
    `SELECT c.* FROM concepts c
     JOIN list_concepts lc ON lc.concept_id = c.id
     WHERE lc.list_id = $1
     ORDER BY c.name ASC`,
    [listId],
  );
  return rows;
}

export async function addConceptToList(listId: number, conceptId: number): Promise<void> {
  await db.query(
    'INSERT INTO list_concepts (list_id, concept_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [listId, conceptId],
  );
}

export async function removeConceptFromList(listId: number, conceptId: number): Promise<boolean> {
  const { rowCount } = await db.query(
    'DELETE FROM list_concepts WHERE list_id = $1 AND concept_id = $2',
    [listId, conceptId],
  );
  return (rowCount ?? 0) > 0;
}

// ── Edges in a list ───────────────────────────────────────────────────────────

const EDGE_VIEW_SELECT = `
  SELECT ce.id, ce.author_id, ce.description, ce.meta, ce.created_at,
         ce.source_id,       cs.name AS source_name,
         ce.relationship_id, cr.name AS relationship_name,
         ce.target_id,       ct.name AS target_name
  FROM concept_edges ce
  JOIN concepts cs ON cs.id = ce.source_id
  JOIN concepts cr ON cr.id = ce.relationship_id
  JOIN concepts ct ON ct.id = ce.target_id`;

export async function getListEdges(listId: number): Promise<ConceptEdgeView[]> {
  const { rows } = await db.query<ConceptEdgeView>(
    `${EDGE_VIEW_SELECT}
     JOIN list_edges le ON le.edge_id = ce.id
     WHERE le.list_id = $1
     ORDER BY ce.created_at DESC`,
    [listId],
  );
  return rows;
}

export async function addEdgeToList(listId: number, edgeId: number): Promise<void> {
  await db.query(
    'INSERT INTO list_edges (list_id, edge_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [listId, edgeId],
  );
}

export async function removeEdgeFromList(listId: number, edgeId: number): Promise<boolean> {
  const { rowCount } = await db.query(
    'DELETE FROM list_edges WHERE list_id = $1 AND edge_id = $2',
    [listId, edgeId],
  );
  return (rowCount ?? 0) > 0;
}
