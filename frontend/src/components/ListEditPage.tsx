import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Plus, X, Pencil, Check } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';
import ConceptPicker from './ConceptPicker';

export default function ListEditPage() {
  const { spaceId: spaceIdStr, listId: listIdStr } = useParams<{ spaceId: string; listId: string }>();
  const spaceId = Number(spaceIdStr);
  const listId = Number(listIdStr);
  const token = useAuthStore((s) => s.token)!;
  const navigate = useNavigate();

  const [list, setList] = useState<api.List | null>(null);
  const [space, setSpace] = useState<api.SpaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Rename list / edit description
  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [editDesc, setEditDesc] = useState('');

  // All concepts in the space (shared pool for pickers)
  const [spaceConcepts, setSpaceConcepts] = useState<api.Concept[]>([]);
  // Concepts in this list
  const [listConcepts, setListConcepts] = useState<api.Concept[]>([]);
  // Add-concept picker state
  const [addConceptId, setAddConceptId] = useState('');

  // Edges in this list
  const [listEdges, setListEdges] = useState<api.ConceptEdgeView[]>([]);
  // Add-edge form state
  const [addSrc, setAddSrc] = useState('');
  const [addRel, setAddRel] = useState('');
  const [addTgt, setAddTgt] = useState('');
  // "add existing edge" dropdown mode vs "create new edge" form
  const [edgeMode, setEdgeMode] = useState<'existing' | 'new'>('existing');
  const [spaceEdges, setSpaceEdges] = useState<api.ConceptEdgeView[]>([]);
  const [addEdgeId, setAddEdgeId] = useState('');

  const [conceptError, setConceptError] = useState('');
  const [edgeError, setEdgeError] = useState('');

  const isOwner = space?.mode === 'owner';

  useEffect(() => {
    Promise.all([
      api.getList(token, spaceId, listId),
      api.getSpaceDetail(token, spaceId),
      api.getListConcepts(token, spaceId, listId),
      api.getListEdges(token, spaceId, listId),
      api.listConcepts(token, spaceId, { limit: 500, offset: 0 }),
      api.listEdges(token, spaceId, { limit: 500, offset: 0 }),
    ])
      .then(([l, sp, lc, le, sc, se]) => {
        setList(l);
        setSpace(sp);
        setListConcepts(lc);
        setListEdges(le);
        setSpaceConcepts(sc.items);
        setSpaceEdges(se.items);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [spaceId, listId]);

  function appendConcept(c: api.Concept) {
    setSpaceConcepts((prev) => [...prev, c]);
  }

  // ── List rename ──────────────────────────────────────────────────────────────

  async function commitNameEdit() {
    if (!editName.trim() || !list) return;
    try {
      const updated = await api.updateList(token, spaceId, list.id, { name: editName.trim() });
      setList(updated);
      setEditingName(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to rename list'); }
  }

  async function commitDescEdit() {
    if (!list) return;
    try {
      const updated = await api.updateList(token, spaceId, list.id, { description: editDesc });
      setList(updated);
      setEditingDesc(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update description'); }
  }

  // ── Concepts ─────────────────────────────────────────────────────────────────

  async function handleAddConcept() {
    if (!addConceptId) return;
    const id = Number(addConceptId);
    try {
      await api.addConceptToList(token, spaceId, listId, id);
      const concept = spaceConcepts.find((c) => c.id === id);
      if (concept) setListConcepts((prev) => [...prev, concept]);
      setAddConceptId('');
    } catch (e: unknown) { setConceptError(e instanceof Error ? e.message : 'Failed to add concept'); }
  }

  async function handleRemoveConcept(conceptId: number) {
    try {
      await api.removeConceptFromList(token, spaceId, listId, conceptId);
      setListConcepts((prev) => prev.filter((c) => c.id !== conceptId));
    } catch (e: unknown) { setConceptError(e instanceof Error ? e.message : 'Failed to remove concept'); }
  }

  // ── Edges ─────────────────────────────────────────────────────────────────────

  /** Add edge + auto-add source/target concepts if not already in the list */
  async function addEdgeWithNodes(edge: api.ConceptEdgeView) {
    await api.addEdgeToList(token, spaceId, listId, edge.id);
    setListEdges((prev) => [...prev, edge]);

    const toAdd = [
      { id: edge.source_id, name: edge.source_name },
      { id: edge.target_id, name: edge.target_name },
    ].filter(({ id }) => !listConcepts.some((c) => c.id === id));

    await Promise.all(toAdd.map(({ id }) => api.addConceptToList(token, spaceId, listId, id)));
    if (toAdd.length > 0) {
      setListConcepts((prev) => [
        ...prev,
        ...toAdd.map(({ id, name }) => {
          const full = spaceConcepts.find((c) => c.id === id);
          return full ?? { id, name, description: '', space_id: spaceId, author_id: null, meta: {}, created_at: '' };
        }),
      ]);
    }
  }

  async function handleAddExistingEdge() {
    if (!addEdgeId) return;
    const edge = spaceEdges.find((e) => e.id === Number(addEdgeId));
    if (!edge) return;
    try {
      await addEdgeWithNodes(edge);
      setAddEdgeId('');
    } catch (e: unknown) { setEdgeError(e instanceof Error ? e.message : 'Failed to add edge'); }
  }

  async function handleCreateAndAddEdge(e: React.FormEvent) {
    e.preventDefault();
    if (!addSrc || !addRel || !addTgt) return;
    try {
      const edge = await api.createEdge(token, spaceId, Number(addSrc), Number(addRel), Number(addTgt));
      setSpaceEdges((prev) => [...prev, edge]);
      await addEdgeWithNodes(edge);
      setAddSrc(''); setAddRel(''); setAddTgt('');
    } catch (e: unknown) { setEdgeError(e instanceof Error ? e.message : 'Failed to create edge'); }
  }

  async function handleRemoveEdge(edgeId: number) {
    try {
      await api.removeEdgeFromList(token, spaceId, listId, edgeId);
      setListEdges((prev) => prev.filter((e) => e.id !== edgeId));
    } catch (e: unknown) { setEdgeError(e instanceof Error ? e.message : 'Failed to remove edge'); }
  }

  const listConceptIds = new Set(listConcepts.map((c) => c.id));
  const listEdgeIds = new Set(listEdges.map((e) => e.id));
  const availableConcepts = spaceConcepts.filter((c) => !listConceptIds.has(c.id));
  const availableEdges = spaceEdges.filter((e) => !listEdgeIds.has(e.id));

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><span className="loading loading-spinner loading-md" /></div>;
  }

  if (error || !list) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Link to={`/spaces/${spaceId}`} className="btn btn-ghost btn-sm gap-1 mb-6 -ml-2"><ChevronLeft size={16} /> Back</Link>
        <div className="alert alert-error"><span>{error || 'List not found'}</span></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Link to={`/spaces/${spaceId}`} className="btn btn-ghost btn-sm gap-1 mb-4 -ml-2">
        <ChevronLeft size={16} /> {space?.name ?? 'Space'}
      </Link>

      {/* List name + description header */}
      <div className="flex flex-col gap-2 mb-8">
        <div className="flex items-center gap-3">
          {editingName ? (
            <div className="flex gap-2 items-center flex-1">
              <input
                autoFocus
                className="input input-bordered input-md flex-1 text-xl font-bold"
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
              <h1 className="text-2xl font-bold flex-1">{list.name}</h1>
              {isOwner && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => { setEditName(list.name); setEditingName(true); }}
                  title="Rename list"
                >
                  <Pencil size={15} />
                </button>
              )}
            </>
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
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setEditingDesc(false);
                }}
              />
              <div className="flex gap-1 flex-col">
                <button className="btn btn-success btn-sm" onClick={commitDescEdit}><Check size={14} /></button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingDesc(false)}><X size={14} /></button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-base-content/70 flex-1 text-sm whitespace-pre-wrap">
                {list.description || (isOwner ? <span className="italic text-base-content/40">No description — click to add</span> : '')}
              </p>
              {isOwner && (
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => { setEditDesc(list.description); setEditingDesc(true); }}
                  title="Edit description"
                >
                  <Pencil size={13} />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-8">

        {/* ── Concepts ───────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3">Concepts</h2>

          {isOwner && (
            <div className="flex gap-2 mb-4 items-center flex-wrap">
              <ConceptPicker
                token={token}
                spaceId={spaceId}
                concepts={availableConcepts}
                value={addConceptId}
                onChange={setAddConceptId}
                placeholder="Select or create concept…"
                onCreated={(c) => { appendConcept(c); setAddConceptId(String(c.id)); }}
              />
              <button
                className="btn btn-primary btn-sm gap-1"
                onClick={handleAddConcept}
                disabled={!addConceptId}
              >
                <Plus size={15} /> Add to list
              </button>
            </div>
          )}

          {conceptError && (
            <div className="alert alert-error flex justify-between mb-2">
              <span>{conceptError}</span>
              <button onClick={() => setConceptError('')}><X size={14} /></button>
            </div>
          )}

          <div className="overflow-x-auto rounded-lg shadow">
            <table className="table table-zebra bg-base-100 w-full">
              <thead><tr><th>Name</th>{isOwner && <th></th>}</tr></thead>
              <tbody>
                {listConcepts.length === 0
                  ? <tr><td colSpan={2} className="text-center text-base-content/50 py-6">No concepts in this list.</td></tr>
                  : listConcepts.map((c) => (
                    <tr key={c.id} className="group cursor-pointer hover:bg-base-200" onClick={() => navigate(`/spaces/${spaceId}/concepts/${c.id}`)}>
                      <td className="font-medium">{c.name}</td>
                      {isOwner && (
                        <td onClick={(ev) => ev.stopPropagation()}>
                          <button
                            className="btn btn-ghost btn-xs text-error opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => handleRemoveConcept(c.id)}
                            title="Remove from list"
                          >
                            <X size={13} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Edges ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 className="text-lg font-semibold mb-3">Relationships</h2>

          {isOwner && (
            <div className="card bg-base-200 p-3 mb-4 flex flex-col gap-3">
              {/* Mode toggle */}
              <div className="tabs tabs-sm tabs-bordered self-start">
                <button
                  type="button"
                  className={`tab ${edgeMode === 'existing' ? 'tab-active' : ''}`}
                  onClick={() => setEdgeMode('existing')}
                >
                  Add existing
                </button>
                <button
                  type="button"
                  className={`tab ${edgeMode === 'new' ? 'tab-active' : ''}`}
                  onClick={() => setEdgeMode('new')}
                >
                  Create new
                </button>
              </div>

              {edgeMode === 'existing' ? (
                <div className="flex gap-2 items-center flex-wrap">
                  <select
                    className="select select-bordered select-sm flex-1 min-w-48"
                    value={addEdgeId}
                    onChange={(e) => setAddEdgeId(e.target.value)}
                  >
                    <option value="">Select relationship…</option>
                    {availableEdges.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.source_name} → {e.relationship_name} → {e.target_name}
                      </option>
                    ))}
                  </select>
                  <button
                    className="btn btn-primary btn-sm gap-1"
                    onClick={handleAddExistingEdge}
                    disabled={!addEdgeId}
                  >
                    <Plus size={15} /> Add to list
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreateAndAddEdge} className="flex flex-col gap-2">
                  <p className="text-xs text-base-content/50">
                    Create a new relationship and add it to this list.
                  </p>
                  <div className="flex gap-2 flex-wrap items-start">
                    <ConceptPicker
                      token={token} spaceId={spaceId}
                      concepts={spaceConcepts} value={addSrc} onChange={setAddSrc}
                      placeholder="Source…" onCreated={appendConcept}
                    />
                    <ConceptPicker
                      token={token} spaceId={spaceId}
                      concepts={spaceConcepts} value={addRel} onChange={setAddRel}
                      placeholder="Relationship…" onCreated={appendConcept}
                    />
                    <ConceptPicker
                      token={token} spaceId={spaceId}
                      concepts={spaceConcepts} value={addTgt} onChange={setAddTgt}
                      placeholder="Target…" onCreated={appendConcept}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm gap-1"
                      disabled={!addSrc || !addRel || !addTgt}
                    >
                      <Plus size={15} /> Create &amp; add
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {edgeError && (
            <div className="alert alert-error flex justify-between mb-2">
              <span>{edgeError}</span>
              <button onClick={() => setEdgeError('')}><X size={14} /></button>
            </div>
          )}

          <div className="overflow-x-auto rounded-lg shadow">
            <table className="table table-zebra bg-base-100 w-full">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Relationship</th>
                  <th>Target</th>
                  {isOwner && <th></th>}
                </tr>
              </thead>
              <tbody>
                {listEdges.length === 0
                  ? <tr><td colSpan={4} className="text-center text-base-content/50 py-6">No relationships in this list.</td></tr>
                  : listEdges.map((e) => (
                    <tr key={e.id} className="group cursor-pointer hover:bg-base-200" onClick={() => navigate(`/spaces/${spaceId}/edges/${e.id}`)}>
                      <td className="font-medium">{e.source_name}</td>
                      <td className="text-base-content/60 italic">{e.relationship_name}</td>
                      <td className="font-medium">{e.target_name}</td>
                      {isOwner && (
                        <td onClick={(ev) => ev.stopPropagation()}>
                          <button
                            className="btn btn-ghost btn-xs text-error opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => handleRemoveEdge(e.id)}
                            title="Remove from list"
                          >
                            <X size={13} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
