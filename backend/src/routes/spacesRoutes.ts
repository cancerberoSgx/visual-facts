import { Router, Request, Response } from 'express';
import { requireRole, JwtPayload } from '../auth';
import { AppError } from '../errors';
import { UserRole } from '../enums';
import * as spacesRepo from '../repositories/spacesRepository';
import * as usersRepo from '../repositories/usersRepository';

const router = Router();

type AuthRequest = Request & { user: JwtPayload };

function handleError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
  } else {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

const VALID_VISIBILITY = ['public', 'private'];

/** GET /api/spaces — list spaces the current user belongs to */
router.get('/spaces', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  try {
    res.json(await spacesRepo.getSpacesForUser(user.userId, user.role === UserRole.Root));
  } catch (err) { handleError(res, err); }
});

/** GET /api/spaces/public — search public spaces (any authenticated user) */
router.get('/spaces/public', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const q = String(req.query.q ?? '');
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  try {
    res.json(await spacesRepo.searchPublicSpaces(q, limit, offset));
  } catch (err) { handleError(res, err); }
});

/** GET /api/spaces/:spaceId — get space detail; accessible if public or member */
router.get('/spaces/:spaceId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  try {
    const detail = await spacesRepo.getSpaceDetail(spaceId, user.userId, user.role === UserRole.Root);
    if (!detail) { res.status(404).json({ error: 'Space not found' }); return; }
    res.json(detail);
  } catch (err) { handleError(res, err); }
});

/** POST /api/spaces — create a new space; caller becomes owner */
router.post('/spaces', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const { name } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  try {
    const space = await spacesRepo.createSpace(name.trim(), user.userId);
    res.status(201).json({ ...space, mode: 'owner' });
  } catch (err) { handleError(res, err); }
});

/** PUT /api/spaces/:spaceId — update name, description and/or visibility (owner only) */
router.put('/spaces/:spaceId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const { name, description, visibility } = req.body;

  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    res.status(400).json({ error: 'name must be a non-empty string' });
    return;
  }
  if (visibility !== undefined && !VALID_VISIBILITY.includes(visibility)) {
    res.status(400).json({ error: 'visibility must be public or private' });
    return;
  }
  if (name === undefined && description === undefined && visibility === undefined) {
    res.status(400).json({ error: 'At least one of name, description, visibility is required' });
    return;
  }

  try {
    const mode = await spacesRepo.getUserSpaceMode(user.userId, spaceId, user.role === UserRole.Root);
    if (!mode) { res.status(404).json({ error: 'Space not found' }); return; }
    if (mode !== 'owner') { res.status(403).json({ error: 'Forbidden' }); return; }
    const space = await spacesRepo.updateSpace(spaceId, {
      name: name !== undefined ? name.trim() : undefined,
      description: description !== undefined ? String(description) : undefined,
      visibility,
    });
    res.json(space);
  } catch (err) { handleError(res, err); }
});

/** DELETE /api/spaces/:spaceId — delete a space (owner only) */
router.delete('/spaces/:spaceId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  try {
    const mode = await spacesRepo.getUserSpaceMode(user.userId, spaceId, user.role === UserRole.Root);
    if (!mode) { res.status(404).json({ error: 'Space not found' }); return; }
    if (mode !== 'owner') { res.status(403).json({ error: 'Forbidden' }); return; }
    await spacesRepo.deleteSpace(spaceId);
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

/** GET /api/spaces/:spaceId/users — list members (owner only) */
router.get('/spaces/:spaceId/users', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  try {
    const mode = await spacesRepo.getUserSpaceMode(user.userId, spaceId, user.role === UserRole.Root);
    if (!mode) { res.status(404).json({ error: 'Space not found' }); return; }
    if (mode !== 'owner') { res.status(403).json({ error: 'Forbidden' }); return; }
    res.json(await spacesRepo.getSpaceUsers(spaceId));
  } catch (err) { handleError(res, err); }
});

/** POST /api/spaces/:spaceId/users — add user by email (owner only) */
router.post('/spaces/:spaceId/users', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const { email, mode = 'guest' } = req.body;
  if (!email) { res.status(400).json({ error: 'email is required' }); return; }
  if (!['owner', 'guest'].includes(mode)) {
    res.status(400).json({ error: 'mode must be owner or guest' });
    return;
  }
  try {
    const requesterMode = await spacesRepo.getUserSpaceMode(user.userId, spaceId, user.role === UserRole.Root);
    if (!requesterMode) { res.status(404).json({ error: 'Space not found' }); return; }
    if (requesterMode !== 'owner') { res.status(403).json({ error: 'Forbidden' }); return; }
    const target = await usersRepo.findByEmail(email);
    if (!target) { res.status(404).json({ error: 'User not found' }); return; }
    await spacesRepo.addUserToSpace(spaceId, target.id, mode);
    res.status(201).json({ user_id: target.id, email: target.email, mode });
  } catch (err) { handleError(res, err); }
});

/** DELETE /api/spaces/:spaceId/users/:userId — remove user from space (owner only) */
router.delete('/spaces/:spaceId/users/:userId', requireRole(), async (req: Request, res: Response): Promise<void> => {
  const user = (req as AuthRequest).user;
  const spaceId = Number(req.params.spaceId);
  const userId = Number(req.params.userId);
  try {
    const mode = await spacesRepo.getUserSpaceMode(user.userId, spaceId, user.role === UserRole.Root);
    if (!mode) { res.status(404).json({ error: 'Space not found' }); return; }
    if (mode !== 'owner') { res.status(403).json({ error: 'Forbidden' }); return; }
    await spacesRepo.removeUserFromSpace(spaceId, userId);
    res.status(204).send();
  } catch (err) { handleError(res, err); }
});

export default router;
