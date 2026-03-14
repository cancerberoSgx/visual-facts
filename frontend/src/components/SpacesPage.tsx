import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Pencil, ChevronRight, X } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';

export default function SpacesPage() {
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
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create space');
    }
  }

  async function handleDelete(spaceId: number) {
    if (!confirm('Delete this space? This cannot be undone.')) return;
    try {
      await api.deleteSpace(token, spaceId);
      setSpaces((prev) => prev.filter((s) => s.id !== spaceId));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete space');
    }
  }

  async function handleRename(spaceId: number) {
    if (!editName.trim()) return;
    try {
      const updated = await api.updateSpace(token, spaceId, editName.trim());
      setSpaces((prev) => prev.map((s) => s.id === spaceId ? { ...s, name: updated.name } : s));
      setEditingId(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to rename space');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <span className="loading loading-spinner loading-md" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Spaces</h1>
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
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => { setCreating(false); setNewName(''); }}
          >
            Cancel
          </button>
        </form>
      )}

      <div className="flex flex-col gap-2">
        {spaces.length === 0 && (
          <p className="text-base-content/50 text-center py-12">No spaces yet.</p>
        )}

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
                    <Link
                      to={`/spaces/${space.id}`}
                      className="flex-1 font-semibold hover:text-primary transition-colors"
                    >
                      {space.name}
                    </Link>

                    <span className={`badge badge-sm ${isOwner ? 'badge-primary' : 'badge-ghost'}`}>
                      {space.mode}
                    </span>

                    {isOwner && (
                      <>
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
    </div>
  );
}
