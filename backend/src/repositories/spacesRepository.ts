import { db } from '../db';

export interface Space {
  id: number;
  name: string;
  created_at: string;
  mode: string;
}

export interface SpaceUser {
  user_id: number;
  email: string;
  mode: string;
}

export async function getSpacesForUser(userId: number, isRoot: boolean): Promise<Space[]> {
  if (isRoot) {
    const { rows } = await db.query<Space>(
      `SELECT s.id, s.name, s.created_at, 'owner' AS mode FROM spaces s ORDER BY s.created_at`,
    );
    return rows;
  }
  const { rows } = await db.query<Space>(
    `SELECT s.id, s.name, s.created_at, su.mode
     FROM spaces s
     JOIN space_users su ON su.space_id = s.id
     WHERE su.user_id = $1
     ORDER BY s.created_at`,
    [userId],
  );
  return rows;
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

export async function getSpaceById(id: number): Promise<Omit<Space, 'mode'> | null> {
  const { rows } = await db.query<Omit<Space, 'mode'>>(
    'SELECT id, name, created_at FROM spaces WHERE id = $1',
    [id],
  );
  return rows[0] ?? null;
}

export async function createSpace(name: string, ownerUserId: number): Promise<Omit<Space, 'mode'>> {
  const { rows: [space] } = await db.query<Omit<Space, 'mode'>>(
    'INSERT INTO spaces (name) VALUES ($1) RETURNING id, name, created_at',
    [name],
  );
  await db.query(
    'INSERT INTO space_users (space_id, user_id, mode) VALUES ($1, $2, $3)',
    [space.id, ownerUserId, 'owner'],
  );
  return space;
}

export async function updateSpace(id: number, name: string): Promise<Omit<Space, 'mode'>> {
  const { rows: [space] } = await db.query<Omit<Space, 'mode'>>(
    'UPDATE spaces SET name = $1 WHERE id = $2 RETURNING id, name, created_at',
    [name, id],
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
