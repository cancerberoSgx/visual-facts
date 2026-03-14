import { Router, Request, Response } from 'express';
import { requireRole, JwtPayload } from '../auth';
import { UserRole } from '../enums';
import * as repo from '../repositories/conceptsRepository';
import { getSpaceAccess } from '../repositories/spacesRepository';

const router = Router();
type AuthRequest = Request & { user: JwtPayload };

const LIMIT = 20;

function handleError(res: Response, err: unknown): void {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}

function pageParams(q: Record<string, unknown>) {
  return {
    limit: Math.min(Math.max(Number(q.limit) || LIMIT, 1), 100),
    offset: Math.max(Number(q.offset) || 0, 0),
    orderBy: String(q.orderBy || 'created_at'),
    order: q.order === 'asc' ? 'asc' : 'desc',
  };
}

// ── Concepts ──────────────────────────────────────────────────────────────────

/** GET /api/spaces/:spaceId/concepts */
router.get('/spaces/:spaceId/concepts', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    const q = req.query.q ? String(req.query.q) : undefined;
    res.json(await repo.listConcepts(spaceId, { ...pageParams(req.query as Record<string, unknown>), q }));
  } catch (err) { handleError(res, err); }
});

/** POST /api/spaces/:spaceId/concepts */
router.post('/spaces/:spaceId/concepts', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const { name, description = '', meta = {} } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'name is required' }); return;
  }
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    res.status(201).json(await repo.createConcept(spaceId, user.userId, name.trim(), String(description), meta));
  } catch (err) { handleError(res, err); }
});

/** GET /api/spaces/:spaceId/concepts/:id */
router.get('/spaces/:spaceId/concepts/:id', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const id = Number(req.params.id);
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    const concept = await repo.getConceptById(id, spaceId);
    if (!concept) { res.status(404).json({ error: 'Concept not found' }); return; }
    res.json(concept);
  } catch (err) { handleError(res, err); }
});

/** PUT /api/spaces/:spaceId/concepts/:id */
router.put('/spaces/:spaceId/concepts/:id', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const id = Number(req.params.id);
  const { name, description, meta } = req.body;

  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    res.status(400).json({ error: 'name must be a non-empty string' }); return;
  }
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const updated = await repo.updateConcept(id, spaceId, {
      name: name?.trim(),
      description: description !== undefined ? String(description) : undefined,
      meta,
    });
    if (!updated) { res.status(404).json({ error: 'Concept not found' }); return; }
    res.json(updated);
  } catch (err) { handleError(res, err); }
});

/** DELETE /api/spaces/:spaceId/concepts/:id */
router.delete('/spaces/:spaceId/concepts/:id', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const id = Number(req.params.id);
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const deleted = await repo.deleteConcept(id, spaceId);
    if (!deleted) { res.status(404).json({ error: 'Concept not found' }); return; }
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

// ── Edges ─────────────────────────────────────────────────────────────────────

/** GET /api/spaces/:spaceId/edges */
router.get('/spaces/:spaceId/edges', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    const { limit, offset } = pageParams(req.query as Record<string, unknown>);
    res.json(await repo.listEdges(spaceId, { limit, offset }));
  } catch (err) { handleError(res, err); }
});

/** POST /api/spaces/:spaceId/edges */
router.post('/spaces/:spaceId/edges', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const { source_id, relationship_id, target_id, description = '', meta = {} } = req.body;

  if (!source_id || !relationship_id || !target_id) {
    res.status(400).json({ error: 'source_id, relationship_id, and target_id are required' }); return;
  }
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }

    const [src, rel, tgt] = await Promise.all([
      repo.getConceptById(Number(source_id), spaceId),
      repo.getConceptById(Number(relationship_id), spaceId),
      repo.getConceptById(Number(target_id), spaceId),
    ]);
    if (!src) { res.status(404).json({ error: 'source concept not found in this space' }); return; }
    if (!rel) { res.status(404).json({ error: 'relationship concept not found in this space' }); return; }
    if (!tgt) { res.status(404).json({ error: 'target concept not found in this space' }); return; }

    res.status(201).json(await repo.createEdge(spaceId, user.userId, src.id, rel.id, tgt.id, String(description), meta));
  } catch (err) { handleError(res, err); }
});

/** GET /api/spaces/:spaceId/edges/:id */
router.get('/spaces/:spaceId/edges/:id', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const id = Number(req.params.id);
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canRead) { res.status(403).json({ error: 'Forbidden' }); return; }
    const edge = await repo.getEdgeById(id, spaceId);
    if (!edge) { res.status(404).json({ error: 'Edge not found' }); return; }
    res.json(edge);
  } catch (err) { handleError(res, err); }
});

/** PUT /api/spaces/:spaceId/edges/:id */
router.put('/spaces/:spaceId/edges/:id', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const id = Number(req.params.id);
  const { source_id, relationship_id, target_id, description } = req.body;

  if (source_id === undefined && relationship_id === undefined && target_id === undefined && description === undefined) {
    res.status(400).json({ error: 'At least one of source_id, relationship_id, target_id, description is required' }); return;
  }
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }

    // Verify referenced concepts belong to this space
    if (source_id !== undefined) {
      const src = await repo.getConceptById(Number(source_id), spaceId);
      if (!src) { res.status(404).json({ error: 'source concept not found in this space' }); return; }
    }
    if (relationship_id !== undefined) {
      const rel = await repo.getConceptById(Number(relationship_id), spaceId);
      if (!rel) { res.status(404).json({ error: 'relationship concept not found in this space' }); return; }
    }
    if (target_id !== undefined) {
      const tgt = await repo.getConceptById(Number(target_id), spaceId);
      if (!tgt) { res.status(404).json({ error: 'target concept not found in this space' }); return; }
    }

    const updated = await repo.updateEdge(id, spaceId, {
      sourceId: source_id !== undefined ? Number(source_id) : undefined,
      relationshipId: relationship_id !== undefined ? Number(relationship_id) : undefined,
      targetId: target_id !== undefined ? Number(target_id) : undefined,
      description: description !== undefined ? String(description) : undefined,
    });
    if (!updated) { res.status(404).json({ error: 'Edge not found' }); return; }
    res.json(updated);
  } catch (err) { handleError(res, err); }
});

/** DELETE /api/spaces/:spaceId/edges/:id */
router.delete('/spaces/:spaceId/edges/:id', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const id = Number(req.params.id);
  try {
    const access = await getSpaceAccess(spaceId, user.userId, user.role === UserRole.Root);
    if (!access.exists) { res.status(404).json({ error: 'Space not found' }); return; }
    if (!access.canWrite) { res.status(403).json({ error: 'Forbidden' }); return; }
    const deleted = await repo.deleteEdge(id, spaceId);
    if (!deleted) { res.status(404).json({ error: 'Edge not found' }); return; }
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

export default router;
