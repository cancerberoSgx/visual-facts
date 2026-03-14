const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export interface Me {
  id: number;
  email: string;
  role: string;
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export function login(email: string, password: string) {
  return request<{ token: string }>('/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function register(email: string, password: string) {
  return request<{ token: string }>('/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export function getMe(token: string) {
  return request<Me>('/me', { headers: authHeaders(token) });
}

export function changePassword(token: string, currentPassword: string, newPassword: string) {
  return request<{ message: string }>('/me/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function deleteAccount(token: string, password: string) {
  return fetch(`${BASE}/me`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ password }),
  }).then((res) => {
    if (!res.ok) return res.json().then((d) => { throw new Error(d.error || 'Request failed'); });
  });
}

// ── Admin ────────────────────────────────────────────────────────────────────

export interface Paginated<T> {
  items: T[];
  total: number;
}

export interface AdminUser {
  id: number;
  email: string;
  role: string;
  created_at: string;
}

export function adminGetUser(token: string, userId: number) {
  return request<Me>(`/admin/users/${userId}`, { headers: authHeaders(token) });
}

export function adminSetPassword(token: string, userId: number, newPassword: string) {
  return request<{ message: string }>(`/admin/users/${userId}/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ newPassword }),
  });
}

export function adminDeleteUser(token: string, userId: number) {
  return fetch(`${BASE}/admin/users/${userId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

export function adminGetUsers(token: string, params: Record<string, string | number>) {
  const qs = new URLSearchParams(params as Record<string, string>).toString();
  return request<Paginated<AdminUser>>(`/admin/users?${qs}`, { headers: authHeaders(token) });
}

export function adminSetUserRole(token: string, userId: number, role: string) {
  return request<{ message: string }>(`/admin/users/${userId}/role`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ role }),
  });
}

// ── Spaces ────────────────────────────────────────────────────────────────────

export interface Space {
  id: number;
  name: string;
  visibility: string;
  created_at: string;
  mode: string;
}

export interface SpaceDetail {
  id: number;
  name: string;
  visibility: string;
  created_at: string;
  mode: string | null;
}

export interface PublicSpace {
  id: number;
  name: string;
  visibility: string;
  created_at: string;
  owner_email: string | null;
}

export interface SpaceUser {
  user_id: number;
  email: string;
  mode: string;
}

export function getSpaces(token: string) {
  return request<Space[]>('/spaces', { headers: authHeaders(token) });
}

export function getSpaceDetail(token: string, spaceId: number) {
  return request<SpaceDetail>(`/spaces/${spaceId}`, { headers: authHeaders(token) });
}

export function searchPublicSpaces(token: string, q: string) {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  return request<PublicSpace[]>(`/spaces/public${qs}`, { headers: authHeaders(token) });
}

export function createSpace(token: string, name: string) {
  return request<Space>('/spaces', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ name }),
  });
}

export function updateSpace(token: string, spaceId: number, updates: { name?: string; visibility?: string }) {
  return request<Space>(`/spaces/${spaceId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify(updates),
  });
}

export function deleteSpace(token: string, spaceId: number) {
  return fetch(`${BASE}/spaces/${spaceId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

export function getSpaceUsers(token: string, spaceId: number) {
  return request<SpaceUser[]>(`/spaces/${spaceId}/users`, { headers: authHeaders(token) });
}

export function addUserToSpace(token: string, spaceId: number, email: string, mode = 'guest') {
  return request<SpaceUser>(`/spaces/${spaceId}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ email, mode }),
  });
}

export function removeUserFromSpace(token: string, spaceId: number, userId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/users/${userId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}
