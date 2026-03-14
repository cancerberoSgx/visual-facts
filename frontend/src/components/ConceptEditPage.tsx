import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Pencil, Check, X } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';

export default function ConceptEditPage() {
  const { spaceId: spaceIdStr, conceptId: conceptIdStr } = useParams<{ spaceId: string; conceptId: string }>();
  const spaceId = Number(spaceIdStr);
  const conceptId = Number(conceptIdStr);
  const token = useAuthStore((s) => s.token)!;

  const [concept, setConcept] = useState<api.Concept | null>(null);
  const [space, setSpace] = useState<api.SpaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingName, setEditingName] = useState(false);
  const [editName, setEditName] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [editDesc, setEditDesc] = useState('');

  const isOwner = space?.mode === 'owner';

  useEffect(() => {
    Promise.all([
      api.getConcept(token, spaceId, conceptId),
      api.getSpaceDetail(token, spaceId),
    ])
      .then(([c, sp]) => { setConcept(c); setSpace(sp); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [spaceId, conceptId]);

  async function commitNameEdit() {
    if (!editName.trim() || !concept) return;
    try {
      const updated = await api.updateConcept(token, spaceId, concept.id, { name: editName.trim() });
      setConcept(updated);
      setEditingName(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update name'); }
  }

  async function commitDescEdit() {
    if (!concept) return;
    try {
      const updated = await api.updateConcept(token, spaceId, concept.id, { description: editDesc });
      setConcept(updated);
      setEditingDesc(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update description'); }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen"><span className="loading loading-spinner loading-md" /></div>;
  }

  if (error || !concept) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <Link to={`/spaces/${spaceId}`} className="btn btn-ghost btn-sm gap-1 mb-6 -ml-2"><ChevronLeft size={16} /> Back</Link>
        <div className="alert alert-error"><span>{error || 'Concept not found'}</span></div>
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
        {/* Name */}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Name</span>
          {editingName ? (
            <div className="flex gap-2 items-center">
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
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold flex-1">{concept.name}</h1>
              {isOwner && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => { setEditName(concept.name); setEditingName(true); }}
                  title="Edit name"
                >
                  <Pencil size={15} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-widest text-base-content/40">Description</span>
          {editingDesc ? (
            <div className="flex gap-2 items-start">
              <textarea
                autoFocus
                className="textarea textarea-bordered textarea-sm flex-1"
                rows={4}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setEditingDesc(false);
                }}
              />
              <div className="flex flex-col gap-1">
                <button className="btn btn-success btn-sm" onClick={commitDescEdit}><Check size={14} /></button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingDesc(false)}><X size={14} /></button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <p className="flex-1 text-sm whitespace-pre-wrap text-base-content/80">
                {concept.description || <span className="italic text-base-content/40">{isOwner ? 'No description — click to add' : 'No description'}</span>}
              </p>
              {isOwner && (
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => { setEditDesc(concept.description); setEditingDesc(true); }}
                  title="Edit description"
                >
                  <Pencil size={13} />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="text-xs text-base-content/40">
          Created {new Date(concept.created_at).toLocaleString()}
        </div>
      </div>
    </div>
  );
}
