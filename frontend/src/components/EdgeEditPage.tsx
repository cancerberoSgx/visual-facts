import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Pencil, Check, X } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';
import ConceptPicker from './ConceptPicker';

export default function EdgeEditPage() {
  const { spaceId: spaceIdStr, edgeId: edgeIdStr } = useParams<{ spaceId: string; edgeId: string }>();
  const spaceId = Number(spaceIdStr);
  const edgeId = Number(edgeIdStr);
  const token = useAuthStore((s) => s.token)!;

  const [edge, setEdge] = useState<api.ConceptEdgeView | null>(null);
  const [space, setSpace] = useState<api.SpaceDetail | null>(null);
  const [concepts, setConcepts] = useState<api.Concept[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [editSrc, setEditSrc] = useState('');
  const [editRel, setEditRel] = useState('');
  const [editTgt, setEditTgt] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const isOwner = space?.mode === 'owner';

  useEffect(() => {
    Promise.all([
      api.getEdge(token, spaceId, edgeId),
      api.getSpaceDetail(token, spaceId),
      api.listConcepts(token, spaceId, { limit: 500, offset: 0 }),
    ])
      .then(([e, sp, sc]) => { setEdge(e); setSpace(sp); setConcepts(sc.items); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [spaceId, edgeId]);

  function startEdit() {
    if (!edge) return;
    setEditSrc(String(edge.source_id));
    setEditRel(String(edge.relationship_id));
    setEditTgt(String(edge.target_id));
    setEditDesc(edge.description);
    setEditing(true);
  }

  async function commitEdit() {
    if (!editSrc || !editRel || !editTgt || !edge) return;
    try {
      const updated = await api.updateEdge(token, spaceId, edge.id, {
        source_id: Number(editSrc),
        relationship_id: Number(editRel),
        target_id: Number(editTgt),
        description: editDesc,
      });
      setEdge(updated);
      setEditing(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update'); }
  }

  function appendConcept(c: api.Concept) { setConcepts((prev) => [...prev, c]); }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><span className="loading loading-spinner loading-md" /></div>;
  }

  if (error || !edge) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <Link to={`/spaces/${spaceId}`} className="btn btn-ghost btn-sm gap-1 mb-6 -ml-2"><ChevronLeft size={16} /> Back</Link>
        <div className="alert alert-error"><span>{error || 'Relationship not found'}</span></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Link to={`/spaces/${spaceId}`} className="btn btn-ghost btn-sm gap-1 mb-4 -ml-2">
        <ChevronLeft size={16} /> {space?.name ?? 'Space'}
      </Link>

      {error && (
        <div className="alert alert-error flex justify-between mb-4">
          <span>{error}</span>
          <button onClick={() => setError('')}><X size={14} /></button>
        </div>
      )}

      <div className="card bg-base-100 shadow p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">Relationship</h1>
          {isOwner && !editing && (
            <button className="btn btn-ghost btn-sm" onClick={startEdit} title="Edit">
              <Pencil size={15} />
            </button>
          )}
        </div>

        {editing ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Source</span>
                <ConceptPicker
                  token={token} spaceId={spaceId}
                  concepts={concepts} value={editSrc} onChange={setEditSrc}
                  placeholder="Source concept…" onCreated={appendConcept}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Relationship</span>
                <ConceptPicker
                  token={token} spaceId={spaceId}
                  concepts={concepts} value={editRel} onChange={setEditRel}
                  placeholder="Relationship concept…" onCreated={appendConcept}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Target</span>
                <ConceptPicker
                  token={token} spaceId={spaceId}
                  concepts={concepts} value={editTgt} onChange={setEditTgt}
                  placeholder="Target concept…" onCreated={appendConcept}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Description</span>
                <textarea
                  className="textarea textarea-bordered textarea-sm"
                  rows={4}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Escape') setEditing(false); }}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="btn btn-success btn-sm gap-1"
                onClick={commitEdit}
                disabled={!editSrc || !editRel || !editTgt}
              >
                <Check size={14} /> Save
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 items-baseline">
              <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Source</span>
              <span className="font-medium">{edge.source_name}</span>
              <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Relationship</span>
              <span className="italic text-base-content/70">{edge.relationship_name}</span>
              <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Target</span>
              <span className="font-medium">{edge.target_name}</span>
              <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Description</span>
              <p className="text-sm whitespace-pre-wrap text-base-content/80">
                {edge.description || <span className="italic text-base-content/40">{isOwner ? 'No description — click edit to add' : 'No description'}</span>}
              </p>
            </div>
            <div className="text-xs text-base-content/40">
              Created {new Date(edge.created_at).toLocaleString()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
