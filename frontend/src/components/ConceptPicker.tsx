import { useEffect, useRef, useState } from 'react';
import { Plus, X, Check } from 'lucide-react';
import * as api from '../api';

interface ConceptPickerProps {
  token: string;
  spaceId: number;
  concepts: api.Concept[];
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  onCreated: (c: api.Concept) => void;
}

export default function ConceptPicker({ token, spaceId, concepts, value, onChange, placeholder, onCreated }: ConceptPickerProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (creating) inputRef.current?.focus(); }, [creating]);

  async function handleCreate() {
    if (!name.trim()) return;
    try {
      const c = await api.createConcept(token, spaceId, name.trim());
      onCreated(c);
      onChange(String(c.id));
      setCreating(false);
      setName('');
    } catch { /* surfaced by parent */ }
  }

  if (creating) {
    return (
      <div className="flex gap-1 items-center flex-1 min-w-32">
        <input
          ref={inputRef}
          className="input input-bordered input-xs flex-1"
          placeholder="New concept…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); handleCreate(); }
            if (e.key === 'Escape') { setCreating(false); setName(''); }
          }}
        />
        <button type="button" className="btn btn-xs btn-success" onClick={handleCreate}><Check size={12} /></button>
        <button type="button" className="btn btn-xs btn-ghost" onClick={() => { setCreating(false); setName(''); }}><X size={12} /></button>
      </div>
    );
  }

  return (
    <div className="flex gap-1 items-center flex-1 min-w-32">
      <select
        className="select select-bordered select-sm flex-1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{placeholder}</option>
        {concepts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        title="New concept"
        onClick={() => setCreating(true)}
      >
        <Plus size={13} />
      </button>
    </div>
  );
}
