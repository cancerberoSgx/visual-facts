import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Pencil, ChevronRight, X, Globe, Lock, Search } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';

function VisibilityBadge({ visibility }: { visibility: string }) {
  return visibility === 'public'
    ? <span className="flex items-center gap-1 text-xs text-success"><Globe size={12} /> public</span>
    : <span className="flex items-center gap-1 text-xs text-base-content/40"><Lock size={12} /> private</span>;
}

function MySpaces() {
  const token = useAuthStore((s) => s.token)!;
  const [spaces, setSpaces] = useState<api.Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    api.getSpaces(token)
      .then(setSpaces)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load spaces'))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const space = await api.createSpace(token, newName.trim());
      setSpaces((prev) => [...prev, space]);
      setNewName('');
      setCreating(false);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to create space'); }
  }

  async function handleDelete(spaceId: number) {
    if (!confirm('Delete this space? This cannot be undone.')) return;
    try {
      await api.deleteSpace(token, spaceId);
      setSpaces((prev) => prev.filter((s) => s.id !== spaceId));
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to delete space'); }
  }

  async function handleRename(spaceId: number) {
    if (!editName.trim()) return;
    try {
      const updated = await api.updateSpace(token, spaceId, { name: editName.trim() });
      setSpaces((prev) => prev.map((s) => s.id === spaceId ? { ...s, name: updated.name } : s));
      setEditingId(null);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to rename space'); }
  }

  async function handleToggleVisibility(space: api.Space) {
    const next = space.visibility === 'public' ? 'private' : 'public';
    try {
      const updated = await api.updateSpace(token, space.id, { visibility: next });
      setSpaces((prev) => prev.map((s) => s.id === space.id ? { ...s, visibility: updated.visibility } : s));
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to update visibility'); }
  }

  if (loading) return <div className="flex justify-center py-16"><span className="loading loading-spinner loading-md" /></div>;

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-base-content/50">{spaces.length} space{spaces.length !== 1 ? 's' : ''}</span>
        <button className="btn btn-primary btn-sm gap-1" onClick={() => setCreating(true)}>
          <Plus size={16} /> New Space
        </button>
      </div>

      {error && (
        <div className="alert alert-error mb-4 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')}><X size={16} /></button>
        </div>
      )}

      {creating && (
        <form
          onSubmit={handleCreate}
          className="card bg-base-100 border border-base-300 mb-4 p-4 flex flex-row gap-2 items-center"
        >
          <input
            autoFocus
            className="input input-bordered input-sm flex-1"
            placeholder="Space name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">Create</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setCreating(false); setNewName(''); }}>
            Cancel
          </button>
        </form>
      )}

      <div className="flex flex-col gap-2">
        {spaces.length === 0 && <p className="text-base-content/50 text-center py-12">No spaces yet.</p>}

        {spaces.map((space) => {
          const isOwner = space.mode === 'owner';
          return (
            <div key={space.id} className="card bg-base-100 border border-base-300 shadow-sm">
              <div className="p-4 flex items-center gap-2">
                {editingId === space.id ? (
                  <div className="flex gap-2 flex-1 items-center">
                    <input
                      autoFocus
                      className="input input-bordered input-sm flex-1"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename(space.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                    />
                    <button className="btn btn-primary btn-sm" onClick={() => handleRename(space.id)}>Save</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                  </div>
                ) : (
                  <>
                    <Link to={`/spaces/${space.id}`} className="flex-1 font-semibold hover:text-primary transition-colors">
                      {space.name}
                    </Link>

                    <VisibilityBadge visibility={space.visibility} />

                    <span className={`badge badge-sm ${isOwner ? 'badge-primary' : 'badge-ghost'}`}>
                      {space.mode}
                    </span>

                    {isOwner && (
                      <>
                        <button
                          className="btn btn-ghost btn-xs"
                          title={space.visibility === 'public' ? 'Make private' : 'Make public'}
                          onClick={() => handleToggleVisibility(space)}
                        >
                          {space.visibility === 'public' ? <Lock size={14} /> : <Globe size={14} />}
                        </button>
                        <button
                          className="btn btn-ghost btn-xs"
                          title="Rename"
                          onClick={() => { setEditingId(space.id); setEditName(space.name); }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          className="btn btn-ghost btn-xs text-error"
                          title="Delete"
                          onClick={() => handleDelete(space.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}

                    <Link to={`/spaces/${space.id}`} className="btn btn-ghost btn-xs">
                      <ChevronRight size={16} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Discover() {
  const token = useAuthStore((s) => s.token)!;
  const [q, setQ] = useState('');
  const [results, setResults] = useState<api.PublicSpace[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSearched(true);
    try {
      setResults(await api.searchPublicSpaces(token, q.trim()));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <input
          className="input input-bordered input-sm flex-1"
          placeholder="Search public spaces by name…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit" className="btn btn-primary btn-sm gap-1">
          <Search size={15} /> Search
        </button>
      </form>

      {error && (
        <div className="alert alert-error mb-4 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')}><X size={16} /></button>
        </div>
      )}

      {loading && <div className="flex justify-center py-8"><span className="loading loading-spinner loading-md" /></div>}

      {!loading && searched && results.length === 0 && (
        <p className="text-base-content/50 text-center py-12">No public spaces found.</p>
      )}

      {!loading && !searched && (
        <p className="text-base-content/40 text-center py-12 text-sm">Search for public spaces to discover shared concepts.</p>
      )}

      <div className="flex flex-col gap-2">
        {results.map((space) => (
          <div key={space.id} className="card bg-base-100 border border-base-300 shadow-sm">
            <div className="p-4 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <Link to={`/spaces/${space.id}`} className="font-semibold hover:text-primary transition-colors">
                  {space.name}
                </Link>
                {space.owner_email && (
                  <p className="text-xs text-base-content/40 mt-0.5 truncate">by {space.owner_email}</p>
                )}
              </div>
              <Globe size={14} className="text-success shrink-0" />
              <Link to={`/spaces/${space.id}`} className="btn btn-ghost btn-xs">
                <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function SpacesPage() {
  const [tab, setTab] = useState<'mine' | 'discover'>('mine');

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Spaces</h1>

      <div className="tabs tabs-bordered mb-6">
        <button
          className={`tab ${tab === 'mine' ? 'tab-active' : ''}`}
          onClick={() => setTab('mine')}
        >
          My Spaces
        </button>
        <button
          className={`tab ${tab === 'discover' ? 'tab-active' : ''}`}
          onClick={() => setTab('discover')}
        >
          Discover
        </button>
      </div>

      {tab === 'mine' ? <MySpaces /> : <Discover />}
    </div>
  );
}
