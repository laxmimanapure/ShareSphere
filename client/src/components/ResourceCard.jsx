import { Link } from 'react-router';
import { MapPin, Calendar } from 'lucide-react';
import { getCategoryMeta, formatINR } from '../utils/categories.js';
import { TrustBadge } from './TrustBadge.jsx';

const AVAIL_PILL = {
  AVAILABLE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ON_LOAN: 'bg-amber-50 text-amber-800 border-amber-200',
  BOOKED: 'bg-sky-50 text-sky-800 border-sky-200',
  PAUSED: 'bg-stone-100 text-stone-600 border-stone-200',
};

export function ResourceCard({ resource, reason }) {
  const meta = getCategoryMeta(resource.category);
  const Icon = meta.icon;
  const avail = resource.availability || { status: 'AVAILABLE', label: 'Available' };

  return (
    <Link
      to={`/resources/${resource._id}`}
      className="group bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300/80 transition-all duration-200 flex flex-col"
    >
      <div className="relative h-44 w-full overflow-hidden">
        {resource.imageUrl ? (
          <img
            src={resource.imageUrl}
            alt={resource.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${meta.gradient} flex items-center justify-center relative`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_60%)]" />
            <Icon className="w-12 h-12 text-white/90 group-hover:scale-110 transition-transform duration-300" />
          </div>
        )}

        <span
          className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold border backdrop-blur-sm ${
            AVAIL_PILL[avail.status] || AVAIL_PILL.AVAILABLE
          }`}
        >
          {avail.label}
        </span>

        <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#161B18]/80 text-white backdrop-blur-sm">
          {formatINR(resource.estimatedValue)} value
        </span>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-xs font-semibold text-emerald-700">{resource.category}</span>
          <span className="inline-flex items-center gap-1 text-xs text-stone-500">
            <Calendar className="w-3 h-3" />
            Up to {resource.maxDays}d
          </span>
        </div>

        <h3 className="font-display font-bold text-base text-[#161B18] group-hover:text-emerald-700 transition-colors line-clamp-1 mb-1">
          {resource.title}
        </h3>

        <p className="text-xs text-stone-600 line-clamp-2 mb-3 leading-relaxed flex-1">
          {reason || resource.description}
        </p>

        <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#161B18] truncate">
              {resource.owner?.name || 'Community member'}
            </p>
            <p className="text-[11px] text-stone-500 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{resource.pickupLocation}</span>
            </p>
          </div>
          {resource.owner?.trust && <TrustBadge trust={resource.owner.trust} compact />}
        </div>
      </div>
    </Link>
  );
}
