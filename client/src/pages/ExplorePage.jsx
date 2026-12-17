import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import { Search, Sparkles, SlidersHorizontal, Plus, X, PackageSearch } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { CATEGORIES } from '../utils/categories.js';
import { ResourceCard } from '../components/ResourceCard.jsx';
import { CardSkeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ExplorePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') || '';
  const urlCategory = searchParams.get('category') || 'All';
  const urlAvailability = searchParams.get('availability') || 'all';
  const urlSort = searchParams.get('sort') || 'newest';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  // Need Matcher state
  const [needText, setNeedText] = useState('');
  const [matching, setMatching] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [matchError, setMatchError] = useState('');

  // Sync debounced search into URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== urlSearch) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) next.set('search', searchInput.trim());
        else next.delete('search');
        setSearchParams(next, { replace: true });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, searchParams, setSearchParams]);

  const updateParam = (key, value, defaultVal) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultVal) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams();
    if (urlSearch) qs.set('search', urlSearch);
    if (urlCategory && urlCategory !== 'All') qs.set('category', urlCategory);
    if (urlAvailability && urlAvailability !== 'all') qs.set('availability', urlAvailability);
    if (urlSort && urlSort !== 'newest') qs.set('sort', urlSort);

    apiRequest(`/resources?${qs.toString()}`)
      .then((res) => {
        if (active) setResources(res.resources || []);
      })
      .catch(() => {
        if (active) setResources([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [urlSearch, urlCategory, urlAvailability, urlSort]);

  const handleMatch = async (e) => {
    e.preventDefault();
    if (needText.trim().length < 3) {
      setMatchError('Describe what you need in a few words.');
      return;
    }
    setMatchError('');
    setMatching(true);
    try {
      const res = await apiRequest('/ai/match', {
        method: 'POST',
        body: { need: needText.trim() },
      });
      setMatchResult(res);
    } catch (err) {
      setMatchError(err.message || 'Could not match items right now.');
    } finally {
      setMatching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Explore items</h1>
          <p className="text-sm text-stone-600">
            Browse gear shared by students and neighbours nearby.
          </p>
        </div>
        {user && (
          <Link
            to="/resources/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors self-start"
          >
            <Plus className="w-4 h-4" />
            <span>List an item</span>
          </Link>
        )}
      </div>

      {/* Need Matcher */}
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h2 className="font-display font-bold text-lg">Smart Need Matcher</h2>
          </div>
          {matchResult && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-emerald-100 border border-white/20">
              {matchResult.modeLabel}
            </span>
          )}
        </div>
        <p className="text-xs sm:text-sm text-emerald-100 mb-3.5">
          Tell us what you’re planning (e.g. “weekend trek”, “hostel movie night”, “fixing a shelf”) and we’ll match up to 5 available items.
        </p>
        <form onSubmit={handleMatch} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={needText}
            onChange={(e) => setNeedText(e.target.value)}
            placeholder="Describe what you need..."
            aria-label="Describe what you need"
            className="flex-1 rounded-xl bg-white text-[#161B18] px-4 py-2.5 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
          />
          <button
            type="submit"
            disabled={matching}
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-amber-400 text-[#161B18] hover:bg-amber-300 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            {matching ? 'Matching...' : 'Find matches'}
          </button>
          {matchResult && (
            <button
              type="button"
              onClick={() => {
                setMatchResult(null);
                setNeedText('');
              }}
              className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </form>
        {matchError && <p className="text-xs text-amber-200 mt-2">{matchError}</p>}

        {matchResult && (
          <div className="mt-5 pt-5 border-t border-white/15">
            {matchResult.matches.length === 0 ? (
              <p className="text-sm text-emerald-100">
                No available items matched that description right now.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchResult.matches.map((m) => (
                  <ResourceCard
                    key={m.resource._id}
                    resource={m.resource}
                    reason={m.reason}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 space-y-4 shadow-xs">
        <div className="grid sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search cameras, drills, books, locations..."
              aria-label="Search items"
              className="w-full rounded-xl border border-stone-300 pl-10 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="sm:col-span-3">
            <select
              value={urlAvailability}
              onChange={(e) => updateParam('availability', e.target.value, 'all')}
              aria-label="Filter by availability"
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All availability</option>
              <option value="available">Available now</option>
              <option value="on_loan">Currently on loan</option>
              <option value="booked">Booked upcoming</option>
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-stone-400 shrink-0 hidden sm:block" />
            <select
              value={urlSort}
              onChange={(e) => updateParam('sort', e.target.value, 'newest')}
              aria-label="Sort items"
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="newest">Newest first</option>
              <option value="trust_desc">Highest owner trust</option>
              <option value="value_desc">Value: High to Low</option>
              <option value="value_asc">Value: Low to High</option>
            </select>
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['All', ...CATEGORIES].map((cat) => {
            const active = urlCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => updateParam('category', cat, 'All')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-[#FAF8F5] text-stone-700 border-stone-200 hover:border-emerald-300'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No matching items found"
          description="Try clearing a filter or searching with broader keywords."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearchParams({}, { replace: true });
              }}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
            >
              Reset filters
            </button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((item) => (
            <ResourceCard key={item._id} resource={item} />
          ))}
        </div>
      )}
    </div>
  );
}
