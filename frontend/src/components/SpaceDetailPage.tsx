import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

export default function SpaceDetailPage() {
  return (
    <div className="max-w-2xl mx-auto p-6">
      <Link to="/spaces" className="btn btn-ghost btn-sm gap-1 mb-6 -ml-2">
        <ChevronLeft size={16} /> Spaces
      </Link>

      <div className="text-center text-base-content/40 select-none py-24">
        <p className="text-lg font-semibold">Content coming soon</p>
      </div>
    </div>
  );
}
