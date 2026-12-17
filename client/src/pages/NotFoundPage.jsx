import { Link } from 'react-router';
import { Compass, Home } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="bg-white rounded-3xl border border-stone-200/80 p-8 sm:p-12 text-center max-w-md w-full shadow-xs">
        <p className="font-display text-5xl font-extrabold text-emerald-600 mb-2">404</p>
        <h1 className="font-display text-2xl font-bold mb-2">Page not found</h1>
        <p className="text-sm text-stone-600 mb-6">
          That link doesn’t exist in ShareSphere. Let’s get you back to the community.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-stone-300 hover:bg-stone-50"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Compass className="w-4 h-4" />
            <span>Explore</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
