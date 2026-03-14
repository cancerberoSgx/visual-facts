import { db } from '../db';

export interface Space {
  id: number;
  name: string;
  description: string;
  visibility: string;
  created_at: string;
  mode: string;
}

export interface SpaceDetail {
  id: number;
  name: string;
  description: string;
  visibility: string;
  created_at: string;
  mode: string | null;
}

export interface PublicSpace {
  id: number;
  name: string;
  description: string;
  visibility: string;
  created_at: string;
  owner_email: string | null;
}

export interface SpaceUser {
  user_id: number;
  email: string;
  mode: string;
}

export async function getSpacesForUser(userId: number, isRoot: boolean): Promise<Space[]> {
  if (isRoot) {
    const { rows } = await db.query<Space>(
      `SELECT s.id, s.name, s.description, s.visibility, s.created_at, 'owner' AS mode FROM spaces s ORDER BY s.created_at`,
    );
    return rows;
  }
  const { rows } = await db.query<Space>(
    `SELECT s.id, s.name, s.description, s.visibility, s.created_at, su.mode
     FROM spaces s
     JOIN space_users su ON su.space_id = s.id
     WHERE su.user_id = $1
     ORDER BY s.created_at`,
    [userId],
  );
  return rows;
}

/** Returns space detail with user's mode. Returns null if not found or private+non-member. */
export async function getSpaceDetail(spaceId: number, userId: number, isRoot: boolean): Promise<SpaceDetail | null> {
  const { rows } = await db.query<Omit<SpaceDetail, 'mode'>>(
    'SELECT id, name, description, visibility, created_at FROM spaces WHERE id = $1',
    [spaceId],
  );
  if (!rows[0]) return null;
  const space = rows[0];

  if (isRoot) return { ...space, mode: 'owner' };

  const { rows: suRows } = await db.query<{ mode: string }>(
    'SELECT mode FROM space_users WHERE space_id = $1 AND user_id = $2',
    [spaceId, userId],
  );
  const mode = suRows[0]?.mode ?? null;

  if (space.visibility === 'private' && mode === null) return null;
  return { ...space, mode };
}

export async function getUserSpaceMode(userId: number, spaceId: number, isRoot: boolean): Promise<string | null> {
  if (isRoot) {
    const { rows } = await db.query('SELECT 1 FROM spaces WHERE id = $1', [spaceId]);
    return rows.length > 0 ? 'owner' : null;
  }
  const { rows } = await db.query<{ mode: string }>(
    'SELECT mode FROM space_users WHERE space_id = $1 AND user_id = $2',
    [spaceId, userId],
  );
  return rows[0]?.mode ?? null;
}

export async function searchPublicSpaces(q: string, limit: number, offset: number): Promise<PublicSpace[]> {
  const pattern = q ? `%${q}%` : '%';
  const { rows } = await db.query<PublicSpace>(
    `SELECT s.id, s.name, s.description, s.visibility, s.created_at,
            (SELECT u.email FROM space_users su2
             JOIN users u ON u.id = su2.user_id
             WHERE su2.space_id = s.id AND su2.mode = 'owner'
             ORDER BY su2.created_at LIMIT 1) AS owner_email
     FROM spaces s
     WHERE s.visibility = 'public' AND s.name ILIKE $1
     ORDER BY s.name
     LIMIT $2 OFFSET $3`,
    [pattern, limit, offset],
  );
  return rows;
}

export async function createSpace(name: string, ownerUserId: number): Promise<Omit<Space, 'mode'>> {
  const { rows: [space] } = await db.query<Omit<Space, 'mode'>>(
    'INSERT INTO spaces (name) VALUES ($1) RETURNING id, name, description, visibility, created_at',
    [name],
  );
  await db.query(
    'INSERT INTO space_users (space_id, user_id, mode) VALUES ($1, $2, $3)',
    [space.id, ownerUserId, 'owner'],
  );
  return space;
}

export async function updateSpace(id: number, updates: { name?: string; description?: string; visibility?: string }): Promise<Omit<Space, 'mode'>> {
  const { rows: [space] } = await db.query<Omit<Space, 'mode'>>(
    `UPDATE spaces
     SET name        = COALESCE($1, name),
         description = COALESCE($2, description),
         visibility  = COALESCE($3, visibility)
     WHERE id = $4
     RETURNING id, name, description, visibility, created_at`,
    [updates.name ?? null, updates.description ?? null, updates.visibility ?? null, id],
  );
  return space;
}

export async function deleteSpace(id: number): Promise<void> {
  await db.query('DELETE FROM spaces WHERE id = $1', [id]);
}

export async function getSpaceUsers(spaceId: number): Promise<SpaceUser[]> {
  const { rows } = await db.query<SpaceUser>(
    `SELECT su.user_id, u.email, su.mode
     FROM space_users su
     JOIN users u ON u.id = su.user_id
     WHERE su.space_id = $1
     ORDER BY su.mode, u.email`,
    [spaceId],
  );
  return rows;
}

export async function addUserToSpace(spaceId: number, userId: number, mode: string): Promise<void> {
  await db.query(
    `INSERT INTO space_users (space_id, user_id, mode) VALUES ($1, $2, $3)
     ON CONFLICT (space_id, user_id) DO UPDATE SET mode = $3`,
    [spaceId, userId, mode],
  );
}

export async function removeUserFromSpace(spaceId: number, userId: number): Promise<void> {
  await db.query(
    'DELETE FROM space_users WHERE space_id = $1 AND user_id = $2',
    [spaceId, userId],
  );
}

export interface SpaceAccess {
  exists: boolean;
  canRead: boolean;
  canWrite: boolean;
}

/** Returns read/write access for a user on a space.
 *  canRead  = public space OR member
 *  canWrite = owner (or root)
 */
export async function getSpaceAccess(spaceId: number, userId: number, isRoot: boolean): Promise<SpaceAccess> {
  if (isRoot) {
    const { rows } = await db.query('SELECT 1 FROM spaces WHERE id = $1', [spaceId]);
    return { exists: rows.length > 0, canRead: true, canWrite: true };
  }
  const { rows } = await db.query<{ visibility: string; mode: string | null }>(
    `SELECT s.visibility, su.mode
     FROM spaces s
     LEFT JOIN space_users su ON su.space_id = s.id AND su.user_id = $2
     WHERE s.id = $1`,
    [spaceId, userId],
  );
  if (!rows[0]) return { exists: false, canRead: false, canWrite: false };
  const { visibility, mode } = rows[0];
  return {
    exists: true,
    canRead: visibility === 'public' || mode !== null,
    canWrite: mode === 'owner',
  };
}
