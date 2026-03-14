import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Globe, Lock, Trash2, Plus, X, Pencil, Check, List } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';
import Pagination from './Pagination';
import ConceptPicker from './ConceptPicker';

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
      {error && <div className="alert alert-error flex justify-between"><span>{error}</span><button onClick={() => setError('')}><X size={14} /></button></div>}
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
                  <td><button className="btn btn-ghost btn-xs text-error" onClick={() => handleRemove(m.user_id)}><X size={12} /></button></td>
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
  const navigate = useNavigate();
  const [data, setData] = useState<api.Paginated<api.Concept> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [offset, setOffset] = useState(0);
  const [orderBy, setOrderBy] = useState('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');

  // add form
  const [newName, setNewName] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  // inline edit
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  function loadConcepts() {
    setLoading(true);
    api.listConcepts(token, spaceId, { q, limit: LIMIT, offset, orderBy, order })
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }

  useEffect(loadConcepts, [q, offset, orderBy, order]);

  function toggleSort(col: string) {
    if (orderBy === col) setOrder((o) => o === 'asc' ? 'desc' : 'asc');
    else { setOrderBy(col); setOrder('asc'); }
    setOffset(0);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const c = await api.createConcept(token, spaceId, newName.trim());
      setData((d) => d ? { total: d.total + 1, items: [c, ...d.items].slice(0, LIMIT) } : d);
      setNewName('');
      nameRef.current?.focus();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to create'); }
  }

  function startEdit(c: api.Concept) {
    setEditId(c.id);
    setEditName(c.name);
  }

  async function commitEdit(id: number) {
    if (!editName.trim()) return;
    try {
      const updated = await api.updateConcept(token, spaceId, id, { name: editName.trim() });
      setData((d) => d ? { ...d, items: d.items.map((c) => c.id === id ? updated : c) } : d);
      setEditId(null);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update'); }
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
      {/* Add form */}
      {canWrite && (
        <form onSubmit={handleAdd} className="flex gap-2 items-center">
          <input
            ref={nameRef}
            className="input input-bordered input-sm flex-1"
            placeholder="Concept name…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm gap-1"><Plus size={15} /> Add</button>
        </form>
      )}

      {/* Filters */}
      <form className="flex gap-2 flex-wrap" onSubmit={(e) => { e.preventDefault(); setQ(qInput); setOffset(0); }}>
        <input
          className="input input-bordered input-sm flex-1 min-w-40"
          placeholder="Search by name…"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
        />
        <button type="submit" className="btn btn-sm">Search</button>
        {q && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setQ(''); setQInput(''); setOffset(0); }}>
            Clear
          </button>
        )}
      </form>

      {error && <div className="alert alert-error flex justify-between"><span>{error}</span><button onClick={() => setError('')}><X size={14} /></button></div>}

      {loading
        ? <div className="flex justify-center py-8"><span className="loading loading-spinner loading-md" /></div>
        : data && (
          <>
            <div className="overflow-x-auto rounded-lg shadow">
              <table className="table table-zebra bg-base-100 w-full">
                <thead>
                  <tr>
                    <SortTh col="name" label="Name" />
                    <SortTh col="created_at" label="Created" />
                    {canWrite && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {data.items.length === 0
                    ? <tr><td colSpan={3} className="text-center text-base-content/50 py-6">No concepts found.</td></tr>
                    : data.items.map((c) => (
                      <tr key={c.id} className="group">
                        <td>
                          {canWrite && editId === c.id ? (
                            <div className="flex gap-1 items-center">
                              <input
                                autoFocus
                                className="input input-bordered input-xs flex-1"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitEdit(c.id);
                                  if (e.key === 'Escape') setEditId(null);
                                }}
                              />
                              <button className="btn btn-xs btn-success" onClick={() => commitEdit(c.id)}><Check size={12} /></button>
                              <button className="btn btn-xs btn-ghost" onClick={() => setEditId(null)}><X size={12} /></button>
                            </div>
                          ) : (
                            <button
                              className="font-medium hover:underline text-left flex items-center gap-1"
                              onClick={() => navigate(`/spaces/${spaceId}/concepts/${c.id}`)}
                            >
                              {c.name}
                            </button>
                          )}
                        </td>
                        <td className="text-xs text-base-content/60">{new Date(c.created_at).toLocaleDateString()}</td>
                        {canWrite && (
                          <td>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button className="btn btn-ghost btn-xs" onClick={() => startEdit(c)} title="Edit"><Pencil size={13} /></button>
                              <button className="btn btn-ghost btn-xs text-error" onClick={() => handleDelete(c.id)} title="Delete"><Trash2 size={13} /></button>
                            </div>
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
  const navigate = useNavigate();
  const [data, setData] = useState<api.Paginated<api.ConceptEdgeView> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [offset, setOffset] = useState(0);

  // All concepts in the space (used for all three pickers)
  const [concepts, setConcepts] = useState<api.Concept[]>([]);

  // Add form
  const [addSrc, setAddSrc] = useState('');
  const [addRel, setAddRel] = useState('');
  const [addTgt, setAddTgt] = useState('');

  // Inline edit state
  const [editId, setEditId] = useState<number | null>(null);
  const [editSrc, setEditSrc] = useState('');
  const [editRel, setEditRel] = useState('');
  const [editTgt, setEditTgt] = useState('');

  function loadEdges() {
    setLoading(true);
    api.listEdges(token, spaceId, { limit: LIMIT, offset })
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }

  useEffect(loadEdges, [offset]);

  useEffect(() => {
    api.listConcepts(token, spaceId, { limit: 500, offset: 0 })
      .then((r) => setConcepts(r.items))
      .catch(() => {});
  }, []);

  function appendConcept(c: api.Concept) { setConcepts((prev) => [...prev, c]); }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!addSrc || !addRel || !addTgt) return;
    try {
      const edge = await api.createEdge(token, spaceId, Number(addSrc), Number(addRel), Number(addTgt));
      setData((d) => d ? { total: d.total + 1, items: [edge, ...d.items].slice(0, LIMIT) } : d);
      setAddSrc(''); setAddRel(''); setAddTgt('');
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to create edge'); }
  }

  function startEdit(edge: api.ConceptEdgeView) {
    setEditId(edge.id);
    setEditSrc(String(edge.source_id));
    setEditRel(String(edge.relationship_id));
    setEditTgt(String(edge.target_id));
  }

  async function commitEdit(id: number) {
    if (!editSrc || !editRel || !editTgt) return;
    try {
      const updated = await api.updateEdge(token, spaceId, id, {
        source_id: Number(editSrc),
        relationship_id: Number(editRel),
        target_id: Number(editTgt),
      });
      setData((d) => d ? { ...d, items: d.items.map((e) => e.id === id ? updated : e) } : d);
      setEditId(null);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update edge'); }
  }

  async function handleDelete(id: number) {
    try {
      await api.deleteEdge(token, spaceId, id);
      setData((d) => d ? { total: d.total - 1, items: d.items.filter((e) => e.id !== id) } : d);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to delete edge'); }
  }

  const noConceptsYet = canWrite && concepts.length === 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Add form */}
      {canWrite && (
        <form onSubmit={handleAdd} className="card bg-base-200 p-3 flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-base-content/40">New edge</p>
          <div className="flex gap-2 flex-wrap items-start">
            <ConceptPicker
              token={token} spaceId={spaceId}
              concepts={concepts} value={addSrc} onChange={setAddSrc}
              placeholder="Source…"onCreated={appendConcept}
            />
            <ConceptPicker
              token={token} spaceId={spaceId}
              concepts={concepts} value={addRel} onChange={setAddRel}
              placeholder="Relationship…"onCreated={appendConcept}
            />
            <ConceptPicker
              token={token} spaceId={spaceId}
              concepts={concepts} value={addTgt} onChange={setAddTgt}
              placeholder="Target…"onCreated={appendConcept}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm gap-1"
              disabled={!addSrc || !addRel || !addTgt}
            >
              <Plus size={15} /> Add
            </button>
          </div>
          {noConceptsYet && (
            <p className="text-xs text-base-content/50">
              Use the <strong>+</strong> buttons to create concepts inline.
            </p>
          )}
        </form>
      )}

      {error && <div className="alert alert-error flex justify-between"><span>{error}</span><button onClick={() => setError('')}><X size={14} /></button></div>}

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
                      editId === e.id ? (
                        // Inline edit row
                        <tr key={e.id} className="bg-base-200">
                          <td colSpan={canWrite ? 5 : 4}>
                            <div className="flex gap-2 flex-wrap items-start">
                              <ConceptPicker
                                token={token} spaceId={spaceId}
                                concepts={concepts} value={editSrc} onChange={setEditSrc}
                                placeholder="Source…"onCreated={appendConcept}
                              />
                              <ConceptPicker
                                token={token} spaceId={spaceId}
                                concepts={concepts} value={editRel} onChange={setEditRel}
                                placeholder="Relationship…"onCreated={appendConcept}
                              />
                              <ConceptPicker
                                token={token} spaceId={spaceId}
                                concepts={concepts} value={editTgt} onChange={setEditTgt}
                                placeholder="Target…"onCreated={appendConcept}
                              />
                              <div className="flex gap-1">
                                <button className="btn btn-success btn-sm" onClick={() => commitEdit(e.id)} disabled={!editSrc || !editRel || !editTgt}><Check size={14} /> Save</button>
                                <button className="btn btn-ghost btn-sm" onClick={() => setEditId(null)}>Cancel</button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        // Normal row
                        <tr
                          key={e.id}
                          className="group cursor-pointer hover:bg-base-200"
                          onClick={() => navigate(`/spaces/${spaceId}/edges/${e.id}`)}
                        >
                          <td className="font-medium">{e.source_name}</td>
                          <td className="text-base-content/60 italic">{e.relationship_name}</td>
                          <td className="font-medium">{e.target_name}</td>
                          <td className="text-xs text-base-content/60">{new Date(e.created_at).toLocaleDateString()}</td>
                          {canWrite && (
                            <td onClick={(ev) => ev.stopPropagation()}>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button className="btn btn-ghost btn-xs" onClick={() => startEdit(e)} title="Edit"><Pencil size={13} /></button>
                                <button className="btn btn-ghost btn-xs text-error" onClick={() => handleDelete(e.id)} title="Delete"><Trash2 size={13} /></button>
                              </div>
                            </td>
                          )}
                        </tr>
                      )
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

// ── Lists tab ─────────────────────────────────────────────────────────────────

function ListsTab({ spaceId, canWrite }: { spaceId: number; canWrite: boolean }) {
  const token = useAuthStore((s) => s.token)!;
  const navigate = useNavigate();
  const [lists, setLists] = useState<api.List[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  // AI generation modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiListName, setAiListName] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiRunning, setAiRunning] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    api.getLists(token, spaceId)
      .then(setLists)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load lists'))
      .finally(() => setLoading(false));
  }, [spaceId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const list = await api.createList(token, spaceId, newName.trim());
      setLists((prev) => [list, ...prev]);
      setNewName('');
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to create list'); }
  }

  async function handleDelete(id: number) {
    try {
      await api.deleteList(token, spaceId, id);
      setLists((prev) => prev.filter((l) => l.id !== id));
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to delete list'); }
  }

  async function handleGenerateWithAI(e: React.FormEvent) {
    e.preventDefault();
    if (!aiListName.trim() || !aiPrompt.trim()) return;
    setAiRunning(true);
    setAiError('');
    try {
      const { list } = await api.generateListWithAI(token, spaceId, aiListName.trim(), aiPrompt.trim());
      setLists((prev) => [list, ...prev]);
      setAiModalOpen(false);
      setAiListName('');
      setAiPrompt('');
      navigate(`/spaces/${spaceId}/lists/${list.id}`);
    } catch (e: unknown) { setAiError(e instanceof Error ? e.message : 'Generation failed'); }
    finally { setAiRunning(false); }
  }

  async function commitEdit(id: number) {
    if (!editName.trim()) return;
    try {
      const updated = await api.updateList(token, spaceId, id, { name: editName.trim() });
      setLists((prev) => prev.map((l) => l.id === id ? updated : l));
      setEditId(null);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update list'); }
  }

  if (loading) return <div className="flex justify-center py-8"><span className="loading loading-spinner loading-md" /></div>;

  return (
    <div className="flex flex-col gap-4">
      {canWrite && (
        <div className="flex flex-col gap-2">
          <form onSubmit={handleCreate} className="flex gap-2 items-center">
            <input
              className="input input-bordered input-sm flex-1"
              placeholder="New list name…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm gap-1"><Plus size={15} /> Add</button>
            <button
              type="button"
              className="btn btn-secondary btn-sm gap-1"
              onClick={() => setAiModalOpen(true)}
            >
              ✦ Generate with AI
            </button>
          </form>
        </div>
      )}

      {/* AI generation modal */}
      {aiModalOpen && (
        <dialog className="modal modal-open">
          <div className="modal-box flex flex-col gap-4">
            <h3 className="font-bold text-lg">Generate list with AI</h3>
            <form onSubmit={handleGenerateWithAI} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-sm font-medium">List name</span>
                <input
                  autoFocus
                  className="input input-bordered input-sm"
                  placeholder="e.g. rare-earth-minerals"
                  value={aiListName}
                  onChange={(e) => setAiListName(e.target.value)}
                  disabled={aiRunning}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-sm font-medium">Prompt</span>
                <textarea
                  className="textarea textarea-bordered textarea-sm"
                  rows={3}
                  placeholder="e.g. List the 20 most used rare-earth minerals with a short description of each"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  disabled={aiRunning}
                />
              </label>
              {aiError && <p className="text-error text-sm">{aiError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => { setAiModalOpen(false); setAiError(''); }}
                  disabled={aiRunning}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-secondary btn-sm gap-1"
                  disabled={aiRunning || !aiListName.trim() || !aiPrompt.trim()}
                >
                  {aiRunning ? <span className="loading loading-spinner loading-xs" /> : '✦ Generate'}
                </button>
              </div>
            </form>
          </div>
          <div className="modal-backdrop" onClick={() => { if (!aiRunning) { setAiModalOpen(false); setAiError(''); } }} />
        </dialog>
      )}

      {error && <div className="alert alert-error flex justify-between"><span>{error}</span><button onClick={() => setError('')}><X size={14} /></button></div>}

      <div className="overflow-x-auto rounded-lg shadow">
        <table className="table table-zebra bg-base-100 w-full">
          <thead><tr><th>Name</th><th>Created</th>{canWrite && <th></th>}</tr></thead>
          <tbody>
            {lists.length === 0
              ? <tr><td colSpan={3} className="text-center text-base-content/50 py-6">No lists yet.</td></tr>
              : lists.map((l) => (
                <tr key={l.id} className="group">
                  <td>
                    {canWrite && editId === l.id ? (
                      <div className="flex gap-1 items-center">
                        <input
                          autoFocus
                          className="input input-bordered input-xs flex-1"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(l.id);
                            if (e.key === 'Escape') setEditId(null);
                          }}
                        />
                        <button className="btn btn-xs btn-success" onClick={() => commitEdit(l.id)}><Check size={12} /></button>
                        <button className="btn btn-xs btn-ghost" onClick={() => setEditId(null)}><X size={12} /></button>
                      </div>
                    ) : (
                      <button
                        className="font-medium hover:underline text-left"
                        onClick={() => navigate(`/spaces/${spaceId}/lists/${l.id}`)}
                      >
                        <span className="flex items-center gap-1"><List size={14} />{l.name}</span>
                      </button>
                    )}
                  </td>
                  <td className="text-xs text-base-content/60">{new Date(l.created_at).toLocaleDateString()}</td>
                  {canWrite && (
                    <td>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="btn btn-ghost btn-xs" onClick={() => { setEditId(l.id); setEditName(l.name); }} title="Rename"><Pencil size={13} /></button>
                        <button className="btn btn-ghost btn-xs text-error" onClick={() => handleDelete(l.id)} title="Delete"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

type Tab = 'concepts' | 'edges' | 'lists' | 'members';

export default function SpaceDetailPage() {
  const { spaceId } = useParams<{ spaceId: string }>();
  const token = useAuthStore((s) => s.token)!;
  const [space, setSpace] = useState<api.SpaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('concepts');

  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [editDesc, setEditDesc] = useState('');

  useEffect(() => {
    api.getSpaceDetail(token, Number(spaceId))
      .then(setSpace)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load space'))
      .finally(() => setLoading(false));
  }, [spaceId]);

  async function commitNameEdit() {
    if (!editName.trim() || !space) return;
    try {
      const updated = await api.updateSpace(token, Number(spaceId), { name: editName.trim() });
      setSpace((s) => s ? { ...s, name: updated.name } : s);
      setEditingName(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update name'); }
  }

  async function commitDescEdit() {
    if (!space) return;
    try {
      const updated = await api.updateSpace(token, Number(spaceId), { description: editDesc });
      setSpace((s) => s ? { ...s, description: updated.description } : s);
      setEditingDesc(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update description'); }
  }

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

      <div className="flex flex-col gap-2 mb-6">
        <div className="flex items-center gap-3">
          {editingName ? (
            <div className="flex gap-2 items-center flex-1">
              <input
                autoFocus
                className="input input-bordered input-md flex-1 text-2xl font-bold"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitNameEdit();
                  if (e.key === 'Escape') setEditingName(false);
                }}
              />
              <button className="btn btn-success btn-sm" onClick={commitNameEdit}><Check size={14} /></button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingName(false)}><X size={14} /></button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold flex-1">{space.name}</h1>
              {isOwner && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => { setEditName(space.name); setEditingName(true); }}
                  title="Edit name"
                >
                  <Pencil size={15} />
                </button>
              )}
            </>
          )}
          {space.visibility === 'public'
            ? <span className="flex items-center gap-1 text-sm text-success"><Globe size={15} /> public</span>
            : <span className="flex items-center gap-1 text-sm text-base-content/40"><Lock size={15} /> private</span>
          }
          {space.mode && (
            <span className={`badge badge-sm ${isOwner ? 'badge-primary' : 'badge-ghost'}`}>{space.mode}</span>
          )}
        </div>
        <div className="flex items-start gap-2">
          {editingDesc ? (
            <div className="flex gap-2 items-start flex-1">
              <textarea
                autoFocus
                className="textarea textarea-bordered textarea-sm flex-1"
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setEditingDesc(false); }}
              />
              <div className="flex flex-col gap-1">
                <button className="btn btn-success btn-sm" onClick={commitDescEdit}><Check size={14} /></button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingDesc(false)}><X size={14} /></button>
              </div>
            </div>
          ) : (
            <>
              <p className="flex-1 text-sm text-base-content/70 whitespace-pre-wrap">
                {space.description || (isOwner ? <span className="italic text-base-content/40">No description — click to add</span> : '')}
              </p>
              {isOwner && (
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => { setEditDesc(space.description); setEditingDesc(true); }}
                  title="Edit description"
                >
                  <Pencil size={13} />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="tabs tabs-bordered mb-6">
        <button className={`tab ${tab === 'concepts' ? 'tab-active' : ''}`} onClick={() => setTab('concepts')}>Concepts</button>
        <button className={`tab ${tab === 'edges' ? 'tab-active' : ''}`} onClick={() => setTab('edges')}>Edges</button>
        <button className={`tab ${tab === 'lists' ? 'tab-active' : ''}`} onClick={() => setTab('lists')}>Lists</button>
        {isOwner && <button className={`tab ${tab === 'members' ? 'tab-active' : ''}`} onClick={() => setTab('members')}>Members</button>}
      </div>

      {tab === 'concepts' && <ConceptsTab spaceId={Number(spaceId)} canWrite={canWrite} />}
      {tab === 'edges'    && <EdgesTab    spaceId={Number(spaceId)} canWrite={canWrite} />}
      {tab === 'lists'    && <ListsTab    spaceId={Number(spaceId)} canWrite={canWrite} />}
      {tab === 'members'  && isOwner && <MembersPanel spaceId={Number(spaceId)} />}
    </div>
  );
}
