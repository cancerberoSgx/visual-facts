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
  openai_api_key: string | null;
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

export function updateApiKey(token: string, apiKey: string) {
  return request<{ message: string }>('/me/apikey', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ apiKey }),
  });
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

export function updateSpace(token: string, spaceId: number, updates: { name?: string; description?: string; visibility?: string }) {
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

// ── Concepts ──────────────────────────────────────────────────────────────────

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

export function listConcepts(
  token: string,
  spaceId: number,
  params: { q?: string; limit?: number; offset?: number; orderBy?: string; order?: string },
) {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
  );
  const qs = new URLSearchParams(clean as Record<string, string>).toString();
  return request<Paginated<Concept>>(`/spaces/${spaceId}/concepts?${qs}`, { headers: authHeaders(token) });
}

export function createConcept(token: string, spaceId: number, name: string) {
  return request<Concept>(`/spaces/${spaceId}/concepts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ name }),
  });
}

export function getConcept(token: string, spaceId: number, conceptId: number) {
  return request<Concept>(`/spaces/${spaceId}/concepts/${conceptId}`, { headers: authHeaders(token) });
}

export function updateConcept(token: string, spaceId: number, conceptId: number, updates: { name?: string; description?: string; meta?: Record<string, unknown> }) {
  return request<Concept>(`/spaces/${spaceId}/concepts/${conceptId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify(updates),
  });
}

export function deleteConcept(token: string, spaceId: number, conceptId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/concepts/${conceptId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

export function listEdges(token: string, spaceId: number, params: { limit?: number; offset?: number }) {
  const qs = new URLSearchParams(params as Record<string, string>).toString();
  return request<Paginated<ConceptEdgeView>>(`/spaces/${spaceId}/edges?${qs}`, { headers: authHeaders(token) });
}

export function createEdge(
  token: string,
  spaceId: number,
  source_id: number,
  relationship_id: number,
  target_id: number,
) {
  return request<ConceptEdgeView>(`/spaces/${spaceId}/edges`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ source_id, relationship_id, target_id }),
  });
}

export function getEdge(token: string, spaceId: number, edgeId: number) {
  return request<ConceptEdgeView>(`/spaces/${spaceId}/edges/${edgeId}`, { headers: authHeaders(token) });
}

export function updateEdge(
  token: string,
  spaceId: number,
  edgeId: number,
  updates: { source_id?: number; relationship_id?: number; target_id?: number; description?: string },
) {
  return request<ConceptEdgeView>(`/spaces/${spaceId}/edges/${edgeId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify(updates),
  });
}

export function deleteEdge(token: string, spaceId: number, edgeId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/edges/${edgeId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

// ── Lists ─────────────────────────────────────────────────────────────────────

export interface List {
  id: number;
  name: string;
  description: string;
  author_id: number | null;
  created_at: string;
}

export function getLists(token: string, spaceId: number) {
  return request<List[]>(`/spaces/${spaceId}/lists`, { headers: authHeaders(token) });
}

export function createList(token: string, spaceId: number, name: string) {
  return request<List>(`/spaces/${spaceId}/lists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ name }),
  });
}

export function getList(token: string, spaceId: number, listId: number) {
  return request<List>(`/spaces/${spaceId}/lists/${listId}`, { headers: authHeaders(token) });
}

export function updateList(token: string, spaceId: number, listId: number, updates: { name?: string; description?: string }) {
  return request<List>(`/spaces/${spaceId}/lists/${listId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify(updates),
  });
}

export function deleteList(token: string, spaceId: number, listId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/lists/${listId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

export function getListConcepts(token: string, spaceId: number, listId: number) {
  return request<Concept[]>(`/spaces/${spaceId}/lists/${listId}/concepts`, { headers: authHeaders(token) });
}

export function addConceptToList(token: string, spaceId: number, listId: number, conceptId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/lists/${listId}/concepts/${conceptId}`, {
    method: 'POST',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

export function removeConceptFromList(token: string, spaceId: number, listId: number, conceptId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/lists/${listId}/concepts/${conceptId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

export function getListEdges(token: string, spaceId: number, listId: number) {
  return request<ConceptEdgeView[]>(`/spaces/${spaceId}/lists/${listId}/edges`, { headers: authHeaders(token) });
}

export function addEdgeToList(token: string, spaceId: number, listId: number, edgeId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/lists/${listId}/edges/${edgeId}`, {
    method: 'POST',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

export function removeEdgeFromList(token: string, spaceId: number, listId: number, edgeId: number) {
  return fetch(`${BASE}/spaces/${spaceId}/lists/${listId}/edges/${edgeId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  }).then((res) => {
    if (!res.ok) return res.json().then((d: { error?: string }) => { throw new Error(d.error || 'Request failed'); });
  });
}

// ── Actions ───────────────────────────────────────────────────────────────────

export interface GenerateListResult {
  list: List;
  count: number;
}

export function generateListWithAI(token: string, spaceId: number, listName: string, prompt: string) {
  return request<GenerateListResult>('/actions/openai-concept-generation-tool-1', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ spaceId, listName, prompt }),
  });
}
