import { Router, Request, Response } from 'express';
import { requireRole, JwtPayload } from '../auth';
import { UserRole } from '../enums';
import * as repo from '../repositories/listsRepository';
import { getConceptById } from '../repositories/conceptsRepository';
import { getSpaceAccess } from '../repositories/spacesRepository';

const router = Router();
type AuthRequest = Request & { user: JwtPayload };

function handleError(res: Response, err: unknown): void {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}

async function spaceAccess(req: Request, res: Response) {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
  return { spaceId, user, access };
}

// ── Lists within a space ──────────────────────────────────────────────────────

/** GET /api/spaces/:spaceId/lists */
router.get('/spaces/:spaceId/lists', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    res.json(await repo.listLists(spaceId));
  } catch (err) { handleError(res, err); }
});

/** POST /api/spaces/:spaceId/lists */
router.post('/spaces/:spaceId/lists', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const { name } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'name is required' }); return;
  }
  try {
    const { spaceId, user, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    res.status(201).json(await repo.createList(spaceId, user.userId, name.trim()));
  } catch (err) { handleError(res, err); }
});

/** GET /api/spaces/:spaceId/lists/:listId */
router.get('/spaces/:spaceId/lists/:listId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    res.json(list);
  } catch (err) { handleError(res, err); }
});

/** PUT /api/spaces/:spaceId/lists/:listId */
router.put('/spaces/:spaceId/lists/:listId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const { name, description } = req.body;
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    res.status(400).json({ error: 'name must be a non-empty string' }); return;
  }
  if (name === undefined && description === undefined) {
    res.status(400).json({ error: 'At least one of name, description is required' }); return;
  }
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    const updated = await repo.updateList(list.id, {
      name: name !== undefined ? name.trim() : undefined,
      description: description !== undefined ? String(description) : undefined,
    });
    res.json(updated);
  } catch (err) { handleError(res, err); }
});

/** DELETE /api/spaces/:spaceId/lists/:listId */
router.delete('/spaces/:spaceId/lists/:listId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const deleted = await repo.removeListFromSpace(Number(req.params.listId), spaceId);
    if (!deleted) { res.status(404).json({ error: 'List not found' }); return; }
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

// ── Concepts in a list ────────────────────────────────────────────────────────

/** GET /api/spaces/:spaceId/lists/:listId/concepts */
router.get('/spaces/:spaceId/lists/:listId/concepts', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    res.json(await repo.getListConcepts(list.id));
  } catch (err) { handleError(res, err); }
});

/** POST /api/spaces/:spaceId/lists/:listId/concepts/:conceptId */
router.post('/spaces/:spaceId/lists/:listId/concepts/:conceptId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    const conceptId = Number(req.params.conceptId);
    const concept = await getConceptById(conceptId, spaceId);
    if (!concept) { res.status(404).json({ error: 'Concept not found in this space' }); return; }
    await repo.addConceptToList(list.id, conceptId);
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

/** DELETE /api/spaces/:spaceId/lists/:listId/concepts/:conceptId */
router.delete('/spaces/:spaceId/lists/:listId/concepts/:conceptId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    const removed = await repo.removeConceptFromList(list.id, Number(req.params.conceptId));
    if (!removed) { res.status(404).json({ error: 'Concept not in list' }); return; }
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

// ── Edges in a list ───────────────────────────────────────────────────────────

/** GET /api/spaces/:spaceId/lists/:listId/edges */
router.get('/spaces/:spaceId/lists/:listId/edges', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    res.json(await repo.getListEdges(list.id));
  } catch (err) { handleError(res, err); }
});

/** POST /api/spaces/:spaceId/lists/:listId/edges/:edgeId */
router.post('/spaces/:spaceId/lists/:listId/edges/:edgeId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    const edgeId = Number(req.params.edgeId);
    const exists = await checkEdgeInSpace(edgeId, spaceId);
    if (!exists) { res.status(404).json({ error: 'Edge not found in this space' }); return; }
    await repo.addEdgeToList(list.id, edgeId);
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

/** DELETE /api/spaces/:spaceId/lists/:listId/edges/:edgeId */
router.delete('/spaces/:spaceId/lists/:listId/edges/:edgeId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceId, access } = await spaceAccess(req, res);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const list = await repo.getListInSpace(Number(req.params.listId), spaceId);
    if (!list) { res.status(404).json({ error: 'List not found' }); return; }
    const removed = await repo.removeEdgeFromList(list.id, Number(req.params.edgeId));
    if (!removed) { res.status(404).json({ error: 'Edge not in list' }); return; }
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

import { db } from '../db';
async function checkEdgeInSpace(edgeId: number, spaceId: number): Promise<boolean> {
  const { rows } = await db.query<{ id: number }>(
    'SELECT id FROM concept_edges WHERE id = $1 AND space_id = $2',
    [edgeId, spaceId],
  );
  return rows.length > 0;
}

export default router;
