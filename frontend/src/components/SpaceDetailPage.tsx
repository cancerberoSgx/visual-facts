import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Globe, Lock, X } from 'lucide-react';
import { useAuthStore } from '../store';
import * as api from '../api';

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

  return (
    <div className="card bg-base-100 border border-base-300">
      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-base-content/40 mb-3">Members</p>

        {error && (
          <div className="alert alert-error alert-sm mb-3 flex justify-between">
            <span>{error}</span>
            <button onClick={() => setError('')}><X size={14} /></button>
          </div>
        )}

        {loading ? (
          <span className="loading loading-spinner loading-xs" />
        ) : members.length === 0 ? (
          <p className="text-sm text-base-content/50 mb-3">No members yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 mb-4">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center gap-2 text-sm">
                <span className="flex-1 truncate">{m.email}</span>
                <span className={`badge badge-xs ${m.mode === 'owner' ? 'badge-primary' : 'badge-ghost'}`}>
                  {m.mode}
                </span>
                <button
                  className="btn btn-ghost btn-xs text-error"
                  title="Remove"
                  onClick={() => handleRemove(m.user_id)}
                >
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <input
            className="input input-bordered input-xs flex-1"
            placeholder="user@example.com"
            value={addEmail}
            onChange={(e) => setAddEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }}
          />
          <button className="btn btn-primary btn-xs" onClick={handleAdd}>Add</button>
        </div>
      </div>
    </div>
  );
}

export default function SpaceDetailPage() {
  const { spaceId } = useParams<{ spaceId: string }>();
  const token = useAuthStore((s) => s.token)!;
  const [space, setSpace] = useState<api.SpaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSpaceDetail(token, Number(spaceId))
      .then(setSpace)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Failed to load space'))
      .finally(() => setLoading(false));
  }, [spaceId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <span className="loading loading-spinner loading-md" />
      </div>
    );
  }

  if (error || !space) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <Link to="/spaces" className="btn btn-ghost btn-sm gap-1 mb-6 -ml-2">
          <ChevronLeft size={16} /> Spaces
        </Link>
        <div className="alert alert-error"><span>{error || 'Space not found'}</span></div>
      </div>
    );
  }

  const isOwner = space.mode === 'owner';

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Link to="/spaces" className="btn btn-ghost btn-sm gap-1 mb-6 -ml-2">
        <ChevronLeft size={16} /> Spaces
      </Link>

      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <h1 className="text-2xl font-bold flex-1">{space.name}</h1>
        {space.visibility === 'public'
          ? <span className="flex items-center gap-1 text-sm text-success"><Globe size={15} /> public</span>
          : <span className="flex items-center gap-1 text-sm text-base-content/40"><Lock size={15} /> private</span>
        }
        {space.mode && (
          <span className={`badge badge-sm ${isOwner ? 'badge-primary' : 'badge-ghost'}`}>
            {space.mode}
          </span>
        )}
      </div>

      {/* Content placeholder */}
      <div className="text-center text-base-content/40 select-none py-16 mb-8 border border-dashed border-base-300 rounded-xl">
        <p className="text-lg font-semibold">Content coming soon</p>
      </div>

      {/* Members — owners only */}
      {isOwner && <MembersPanel spaceId={Number(spaceId)} />}
    </div>
  );
}
