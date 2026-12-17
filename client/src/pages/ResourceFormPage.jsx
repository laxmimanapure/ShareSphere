import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router';
import { ArrowLeft, Sparkles, Info } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { CATEGORIES } from '../utils/categories.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ResourceCard } from '../components/ResourceCard.jsx';

export function ResourceFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Electronics',
    condition: 'Good',
    tags: '',
    imageUrl: '',
    estimatedValue: '2500',
    maxDays: '5',
    pickupLocation: user?.location ? `${user.community}, ${user.location}` : '',
  });

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // AI Listing Assistant state
  const [assistNotes, setAssistNotes] = useState('');
  const [assisting, setAssisting] = useState(false);
  const [assistMeta, setAssistMeta] = useState(null);

  useEffect(() => {
    if (!isEdit) return;
    apiRequest(`/resources/${id}`)
      .then((res) => {
        const r = res.resource;
        if (String(r.ownerId) !== String(user?._id)) {
          showToast('Only the owner can edit this listing.', 'error');
          navigate(`/resources/${id}`);
          return;
        }
        setForm({
          title: r.title,
          description: r.description,
          category: r.category,
          condition: r.condition,
          tags: (r.tags || []).join(', '),
          imageUrl: r.imageUrl || '',
          estimatedValue: String(r.estimatedValue),
          maxDays: String(r.maxDays),
          pickupLocation: r.pickupLocation,
        });
      })
      .catch((err) => {
        setError(err.message || 'Could not load listing');
      })
      .finally(() => setLoading(false));
  }, [id, isEdit, user?._id, navigate, showToast]);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleAIAssist = async () => {
    if (form.title.trim().length < 2) {
      setFieldErrors((prev) => ({ ...prev, title: 'Enter an item title first to get suggestions' }));
      return;
    }
    setAssisting(true);
    setError('');
    try {
      const res = await apiRequest('/ai/listing-assist', {
        method: 'POST',
        body: { title: form.title.trim(), notes: assistNotes.trim() },
      });
      const s = res.suggestion;
      setForm((prev) => ({
        ...prev,
        category: s.category || prev.category,
        description: s.description || prev.description,
        tags: Array.isArray(s.tags) ? s.tags.join(', ') : prev.tags,
        maxDays: String(s.maxDays || prev.maxDays),
      }));
      setAssistMeta({
        modeLabel: res.modeLabel,
        conditionTips: s.conditionTips,
      });
      showToast(`Suggestions applied (${res.modeLabel})`, 'info');
    } catch (err) {
      showToast(err.message || 'Listing assistant unavailable', 'error');
    } finally {
      setAssisting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      const payload = {
        ...form,
        estimatedValue: Number(form.estimatedValue),
        maxDays: Number(form.maxDays),
      };
      if (isEdit) {
        await apiRequest(`/resources/${id}`, { method: 'PATCH', body: payload });
        showToast('Listing updated!', 'success');
        navigate(`/resources/${id}`);
      } else {
        const res = await apiRequest('/resources', { method: 'POST', body: payload });
        showToast('Item listed for your community!', 'success');
        navigate(`/resources/${res.resource._id}`);
      }
    } catch (err) {
      setError(err.message || 'Could not save listing');
      if (err.fields) setFieldErrors(err.fields);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 bg-stone-200/70 rounded-3xl animate-pulse" />;
  }

  const previewResource = {
    _id: id || 'preview',
    title: form.title || 'Your item title',
    description: form.description || 'Describe condition, included accessories, and ideal use.',
    category: form.category,
    condition: form.condition,
    tags: form.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    imageUrl: form.imageUrl,
    estimatedValue: Number(form.estimatedValue) || 0,
    maxDays: Number(form.maxDays) || 1,
    pickupLocation: form.pickupLocation || 'Your pickup spot',
    owner: user,
    availability: { status: 'AVAILABLE', label: 'Available' },
  };

  return (
    <div className="space-y-6">
      <Link
        to={isEdit ? `/resources/${id}` : '/explore'}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-[#161B18]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </Link>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
          {isEdit ? 'Edit listing' : 'Share an item'}
        </h1>
        <p className="text-sm text-stone-600">
          List something useful for your campus or neighbourhood.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 shadow-xs space-y-5"
        >
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="res-title" className="block text-sm font-semibold mb-1.5">
              Item title
            </label>
            <input
              id="res-title"
              type="text"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g. Canon EOS 1500D DSLR Camera"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {fieldErrors.title && (
              <p className="text-xs text-rose-600 mt-1">{fieldErrors.title}</p>
            )}
          </div>

          {/* AI Listing Assistant Box */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>Listing Assistant</span>
              </div>
              {assistMeta && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white text-emerald-800 border border-emerald-200">
                  {assistMeta.modeLabel}
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={assistNotes}
                onChange={(e) => setAssistNotes(e.target.value)}
                placeholder="Optional quick notes (e.g. includes 32GB card & bag)"
                className="flex-1 rounded-xl bg-white border border-emerald-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={handleAIAssist}
                disabled={assisting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50 shrink-0"
              >
                {assisting ? 'Drafting...' : 'Auto-fill details'}
              </button>
            </div>
            {assistMeta?.conditionTips && (
              <p className="text-xs text-emerald-900 flex items-start gap-2 bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                <span>
                  <strong>Tip:</strong> {assistMeta.conditionTips}
                </span>
              </p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-cat" className="block text-sm font-semibold mb-1.5">
                Category
              </label>
              <select
                id="res-cat"
                value={form.category}
                onChange={(e) => update('category', e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="res-cond" className="block text-sm font-semibold mb-1.5">
                Condition
              </label>
              <select
                id="res-cond"
                value={form.condition}
                onChange={(e) => update('condition', e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="res-desc" className="block text-sm font-semibold mb-1.5">
              Description
            </label>
            <textarea
              id="res-desc"
              rows={4}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Include accessories, any quirks, and care instructions..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {fieldErrors.description && (
              <p className="text-xs text-rose-600 mt-1">{fieldErrors.description}</p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-val" className="block text-sm font-semibold mb-1.5">
                Estimated value (₹)
              </label>
              <input
                id="res-val"
                type="number"
                min="0"
                value={form.estimatedValue}
                onChange={(e) => update('estimatedValue', e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {fieldErrors.estimatedValue && (
                <p className="text-xs text-rose-600 mt-1">{fieldErrors.estimatedValue}</p>
              )}
            </div>

            <div>
              <label htmlFor="res-days" className="block text-sm font-semibold mb-1.5">
                Max borrow days (1–60)
              </label>
              <input
                id="res-days"
                type="number"
                min="1"
                max="60"
                value={form.maxDays}
                onChange={(e) => update('maxDays', e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {fieldErrors.maxDays && (
                <p className="text-xs text-rose-600 mt-1">{fieldErrors.maxDays}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="res-pickup" className="block text-sm font-semibold mb-1.5">
              Pickup location
            </label>
            <input
              id="res-pickup"
              type="text"
              value={form.pickupLocation}
              onChange={(e) => update('pickupLocation', e.target.value)}
              placeholder="e.g. Greenpark Tower 3 Lobby"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {fieldErrors.pickupLocation && (
              <p className="text-xs text-rose-600 mt-1">{fieldErrors.pickupLocation}</p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-tags" className="block text-sm font-semibold mb-1.5">
                Tags (comma-separated)
              </label>
              <input
                id="res-tags"
                type="text"
                value={form.tags}
                onChange={(e) => update('tags', e.target.value)}
                placeholder="camera, dslr, weekend"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="res-img" className="block text-sm font-semibold mb-1.5">
                Image URL (optional)
              </label>
              <input
                id="res-img"
                type="url"
                value={form.imageUrl}
                onChange={(e) => update('imageUrl', e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {fieldErrors.imageUrl && (
                <p className="text-xs text-rose-600 mt-1">{fieldErrors.imageUrl}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Publish listing'}
          </button>
        </form>

        {/* Live Preview */}
        <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-8">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Live card preview
          </p>
          <div className="pointer-events-none">
            <ResourceCard resource={previewResource} />
          </div>
        </div>
      </div>
    </div>
  );
}
