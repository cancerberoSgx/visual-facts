import { db } from '../db';
import type { User } from './usersRepository';

export interface Paginated<T> {
  items: T[];
  total: number;
}

interface PageParams {
  limit: number;
  offset: number;
  orderBy: string;
  order: string;
}

export async function adminGetUsers(
  params: PageParams & { email?: string },
): Promise<Paginated<Omit<User, 'password'>>> {
  const validCols: Record<string, string> = { created_at: 'created_at', email: 'email', role: 'role', id: 'id' };
  const col = validCols[params.orderBy] ?? 'created_at';
  const dir = params.order === 'desc' ? 'DESC' : 'ASC';

  const vals: unknown[] = [];
  const conds: string[] = [];
  if (params.email) {
    vals.push(`%${params.email}%`);
    conds.push(`email ILIKE $${vals.length}`);
  }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

  const { rows: [{ count }] } = await db.query<{ count: string }>(`SELECT COUNT(*) FROM users ${where}`, vals);
  const { rows } = await db.query(
    `SELECT id, email, role, created_at FROM users ${where} ORDER BY ${col} ${dir} LIMIT $${vals.length + 1} OFFSET $${vals.length + 2}`,
    [...vals, params.limit, params.offset],
  );
  return { items: rows, total: Number(count) };
}

export async function adminSetUserRole(userId: number, role: string): Promise<void> {
  await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, userId]);
}
