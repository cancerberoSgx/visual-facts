import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Globe, Lock, Trash2, Plus, X } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';
import Pagination from './Pagination';

const LIMIT = 20;

// ── Members panel ─────────────────────────────────────────────────────────────

function MembersPanel({ spaceId }: { spaceId: number }) {
  const token = useAuthStore((s) => s.token)!;
  const [members, setMembers] = useState<api.SpaceUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [addEmail, setAddEmail] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSpaceUsers(token, spaceId)
      .then(setMembers)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load members'))
      .finally(() => setLoading(false));
  }, [spaceId]);

  async function handleAdd() {
    if (!addEmail.trim()) return;
    try {
      await api.addUserToSpace(token, spaceId, addEmail.trim());
      setMembers(await api.getSpaceUsers(token, spaceId));
      setAddEmail('');
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to add user'); }
  }

  async function handleRemove(userId: number) {
    try {
      await api.removeUserFromSpace(token, spaceId, userId);
      setMembers((prev) => prev.filter((m) => m.user_id !== userId));
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to remove user'); }
  }

  if (loading) return <div className="flex justify-center py-8"><span className="loading loading-spinner loading-md" /></div>;

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div className="alert alert-error flex justify-between">
          <span>{error}</span><button onClick={() => setError('')}><X size={14} /></button>
        </div>
      )}
      <div className="overflow-x-auto rounded-lg shadow">
        <table className="table table-zebra bg-base-100 w-full">
          <thead><tr><th>Email</th><th>Role</th><th></th></tr></thead>
          <tbody>
            {members.length === 0
              ? <tr><td colSpan={3} className="text-center text-base-content/50 py-6">No members yet.</td></tr>
              : members.map((m) => (
                <tr key={m.user_id}>
                  <td>{m.email}</td>
                  <td><span className={`badge badge-sm ${m.mode === 'owner' ? 'badge-primary' : 'badge-ghost'}`}>{m.mode}</span></td>
                  <td>
                    <button className="btn btn-ghost btn-xs text-error" onClick={() => handleRemove(m.user_id)}><X size={12} /></button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        <input
          className="input input-bordered input-sm flex-1"
          placeholder="user@example.com"
          value={addEmail}
          onChange={(e) => setAddEmail(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
        />
        <button className="btn btn-primary btn-sm" onClick={handleAdd}>Add member</button>
      </div>
    </div>
  );
}

// ── Concepts tab ──────────────────────────────────────────────────────────────

function ConceptsTab({ spaceId, canWrite }: { spaceId: number; canWrite: boolean }) {
  const token = useAuthStore((s) => s.token)!;
  const [data, setData] = useState<api.Paginated<api.Concept> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [offset, setOffset] = useState(0);
  const [orderBy, setOrderBy] = useState('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // quick-add form
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('node');
  const nameRef = useRef<HTMLInputElement>(null);

  function fetch() {
    setLoading(true);
    api.listConcepts(token, spaceId, { q, type: typeFilter || undefined, limit: LIMIT, offset, orderBy, order })
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }

  useEffect(fetch, [q, typeFilter, offset, orderBy, order]);

  function toggleSort(col: string) {
    if (orderBy === col) setOrder((o) => o === 'asc' ? 'desc' : 'asc');
    else { setOrderBy(col); setOrder('asc'); }
    setOffset(0);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const c = await api.createConcept(token, spaceId, newName.trim(), newType);
      setData((d) => d ? { total: d.total + 1, items: [c, ...d.items].slice(0, LIMIT) } : d);
      setNewName('');
      nameRef.current?.focus();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to create'); }
  }

  async function handleDelete(id: number) {
    try {
      await api.deleteConcept(token, spaceId, id);
      setData((d) => d ? { total: d.total - 1, items: d.items.filter((c) => c.id !== id) } : d);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to delete'); }
  }

  function SortTh({ col, label }: { col: string; label: string }) {
    return (
      <th className="cursor-pointer select-none hover:bg-base-200 whitespace-nowrap" onClick={() => toggleSort(col)}>
        {label}{orderBy === col ? (order === 'asc' ? ' ↑' : ' ↓') : ''}
      </th>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Quick add */}
      {canWrite && (
        <form onSubmit={handleAdd} className="flex gap-2 items-center">
          <input
            ref={nameRef}
            className="input input-bordered input-sm flex-1"
            placeholder="Concept name…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <select
            className="select select-bordered select-sm"
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
          >
            <option value="node">node</option>
            <option value="relationship">relationship</option>
          </select>
          <button type="submit" className="btn btn-primary btn-sm gap-1"><Plus size={15} /> Add</button>
        </form>
      )}

      {/* Filters */}
      <form
        className="flex gap-2 flex-wrap"
        onSubmit={(e) => { e.preventDefault(); setQ(qInput); setOffset(0); }}
      >
        <input
          className="input input-bordered input-sm flex-1 min-w-40"
          placeholder="Search by name…"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
        />
        <select
          className="select select-bordered select-sm"
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setOffset(0); }}
        >
          <option value="">All types</option>
          <option value="node">node</option>
          <option value="relationship">relationship</option>
        </select>
        <button type="submit" className="btn btn-sm">Search</button>
        {(q || typeFilter) && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setQ(''); setQInput(''); setTypeFilter(''); setOffset(0); }}>
            Clear
          </button>
        )}
      </form>

      {error && (
        <div className="alert alert-error flex justify-between">
          <span>{error}</span><button onClick={() => setError('')}><X size={14} /></button>
        </div>
      )}

      {loading
        ? <div className="flex justify-center py-8"><span className="loading loading-spinner loading-md" /></div>
        : data && (
          <>
            <div className="overflow-x-auto rounded-lg shadow">
              <table className="table table-zebra bg-base-100 w-full">
                <thead>
                  <tr>
                    <SortTh col="name" label="Name" />
                    <SortTh col="type" label="Type" />
                    <SortTh col="created_at" label="Created" />
                    {canWrite && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {data.items.length === 0
                    ? <tr><td colSpan={4} className="text-center text-base-content/50 py-6">No concepts found.</td></tr>
                    : data.items.map((c) => (
                      <tr key={c.id}>
                        <td className="font-medium">{c.name}</td>
                        <td>
                          <span className={`badge badge-sm ${c.type === 'node' ? 'badge-info' : 'badge-secondary'}`}>
                            {c.type}
                          </span>
                        </td>
                        <td className="text-xs text-base-content/60">{new Date(c.created_at).toLocaleDateString()}</td>
                        {canWrite && (
                          <td>
                            <button className="btn btn-ghost btn-xs text-error" onClick={() => handleDelete(c.id)}>
                              <Trash2 size={13} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
            <Pagination offset={offset} limit={LIMIT} total={data.total} onChange={setOffset} />
          </>
        )
      }
    </div>
  );
}

// ── Edges tab ─────────────────────────────────────────────────────────────────

function EdgesTab({ spaceId, canWrite }: { spaceId: number; canWrite: boolean }) {
  const token = useAuthStore((s) => s.token)!;
  const [data, setData] = useState<api.Paginated<api.ConceptEdgeView> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(0);

  // concepts for selects
  const [nodes, setNodes] = useState<api.Concept[]>([]);
  const [rels, setRels] = useState<api.Concept[]>([]);
  const [srcId, setSrcId] = useState('');
  const [relId, setRelId] = useState('');
  const [tgtId, setTgtId] = useState('');

  function fetchEdges() {
    setLoading(true);
    api.listEdges(token, spaceId, { limit: LIMIT, offset })
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }

  useEffect(fetchEdges, [offset]);

  useEffect(() => {
    if (!canWrite) return;
    // load all nodes and relationship concepts for selects (up to 500 each — enough for 10K graph)
    Promise.all([
      api.listConcepts(token, spaceId, { type: 'node', limit: 500, offset: 0 }),
      api.listConcepts(token, spaceId, { type: 'relationship', limit: 500, offset: 0 }),
    ]).then(([n, r]) => { setNodes(n.items); setRels(r.items); })
      .catch(() => {});
  }, [canWrite]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!srcId || !relId || !tgtId) return;
    try {
      const edge = await api.createEdge(token, spaceId, Number(srcId), Number(relId), Number(tgtId));
      setData((d) => d ? { total: d.total + 1, items: [edge, ...d.items].slice(0, LIMIT) } : d);
      setSrcId(''); setRelId(''); setTgtId('');
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to create edge'); }
  }

  async function handleDelete(id: number) {
    try {
      await api.deleteEdge(token, spaceId, id);
      setData((d) => d ? { total: d.total - 1, items: d.items.filter((e) => e.id !== id) } : d);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to delete edge'); }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Quick add */}
      {canWrite && (
        <form onSubmit={handleAdd} className="flex gap-2 flex-wrap items-center">
          <select
            className="select select-bordered select-sm flex-1 min-w-32"
            value={srcId}
            onChange={(e) => setSrcId(e.target.value)}
          >
            <option value="">Source node…</option>
            {nodes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select
            className="select select-bordered select-sm flex-1 min-w-32"
            value={relId}
            onChange={(e) => setRelId(e.target.value)}
          >
            <option value="">Relationship…</option>
            {rels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <select
            className="select select-bordered select-sm flex-1 min-w-32"
            value={tgtId}
            onChange={(e) => setTgtId(e.target.value)}
          >
            <option value="">Target node…</option>
            {nodes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <button
            type="submit"
            className="btn btn-primary btn-sm gap-1"
            disabled={!srcId || !relId || !tgtId}
          >
            <Plus size={15} /> Add
          </button>
        </form>
      )}

      {canWrite && nodes.length === 0 && rels.length === 0 && (
        <p className="text-sm text-base-content/50">
          Create at least one <span className="badge badge-info badge-sm">node</span> and one{' '}
          <span className="badge badge-secondary badge-sm">relationship</span> concept first.
        </p>
      )}

      {error && (
        <div className="alert alert-error flex justify-between">
          <span>{error}</span><button onClick={() => setError('')}><X size={14} /></button>
        </div>
      )}

      {loading
        ? <div className="flex justify-center py-8"><span className="loading loading-spinner loading-md" /></div>
        : data && (
          <>
            <div className="overflow-x-auto rounded-lg shadow">
              <table className="table table-zebra bg-base-100 w-full">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Relationship</th>
                    <th>Target</th>
                    <th>Created</th>
                    {canWrite && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {data.items.length === 0
                    ? <tr><td colSpan={5} className="text-center text-base-content/50 py-6">No edges yet.</td></tr>
                    : data.items.map((e) => (
                      <tr key={e.id}>
                        <td className="font-medium">{e.source_name}</td>
                        <td className="text-base-content/60 italic">{e.relationship_name}</td>
                        <td className="font-medium">{e.target_name}</td>
                        <td className="text-xs text-base-content/60">{new Date(e.created_at).toLocaleDateString()}</td>
                        {canWrite && (
                          <td>
                            <button className="btn btn-ghost btn-xs text-error" onClick={() => handleDelete(e.id)}>
                              <Trash2 size={13} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
            <Pagination offset={offset} limit={LIMIT} total={data.total} onChange={setOffset} />
          </>
        )
      }
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

type Tab = 'concepts' | 'edges' | 'members';

export default function SpaceDetailPage() {
  const { spaceId } = useParams<{ spaceId: string }>();
  const token = useAuthStore((s) => s.token)!;
  const [space, setSpace] = useState<api.SpaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('concepts');

  useEffect(() => {
    api.getSpaceDetail(token, Number(spaceId))
      .then(setSpace)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load space'))
      .finally(() => setLoading(false));
  }, [spaceId]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><span className="loading loading-spinner loading-md" /></div>;
  }

  if (error || !space) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Link to="/spaces" className="btn btn-ghost btn-sm gap-1 mb-6 -ml-2"><ChevronLeft size={16} /> Spaces</Link>
        <div className="alert alert-error"><span>{error || 'Space not found'}</span></div>
      </div>
    );
  }

  const isOwner = space.mode === 'owner';
  const canWrite = isOwner;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Link to="/spaces" className="btn btn-ghost btn-sm gap-1 mb-4 -ml-2"><ChevronLeft size={16} /> Spaces</Link>

      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-2xl font-bold flex-1">{space.name}</h1>
        {space.visibility === 'public'
          ? <span className="flex items-center gap-1 text-sm text-success"><Globe size={15} /> public</span>
          : <span className="flex items-center gap-1 text-sm text-base-content/40"><Lock size={15} /> private</span>
        }
        {space.mode && (
          <span className={`badge badge-sm ${isOwner ? 'badge-primary' : 'badge-ghost'}`}>{space.mode}</span>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs tabs-bordered mb-6">
        <button className={`tab ${tab === 'concepts' ? 'tab-active' : ''}`} onClick={() => setTab('concepts')}>Concepts</button>
        <button className={`tab ${tab === 'edges' ? 'tab-active' : ''}`} onClick={() => setTab('edges')}>Edges</button>
        {isOwner && <button className={`tab ${tab === 'members' ? 'tab-active' : ''}`} onClick={() => setTab('members')}>Members</button>}
      </div>

      {tab === 'concepts' && <ConceptsTab spaceId={Number(spaceId)} canWrite={canWrite} />}
      {tab === 'edges'    && <EdgesTab    spaceId={Number(spaceId)} canWrite={canWrite} />}
      {tab === 'members'  && isOwner && <MembersPanel spaceId={Number(spaceId)} />}
    </div>
  );
}
