import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Tag,
  Edit3,
  PauseCircle,
  PlayCircle,
  Trash2,
  Mail,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatINR, getCategoryMeta } from '../utils/categories.js';
import { TrustBadge, TrustRing } from '../components/TrustBadge.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';

function todayLocalStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function ResourceDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const today = todayLocalStr();
  const [startDate, setStartDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadResource = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/resources/${id}`);
      setResource(res.resource);
    } catch (err) {
      setError(err.message || 'Resource not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResource();
  }, [id, user?._id]);

  const handleBorrow = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await apiRequest('/requests', {
        method: 'POST',
        body: {
          resourceId: resource._id,
          startDate,
          dueDate,
          message,
        },
      });
      showToast('Borrow request sent!', 'success');
      setMessage('');
      await loadResource();
    } catch (err) {
      setFormError(err.message || 'Could not submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePause = async () => {
    setActionLoading(true);
    try {
      const nextState = resource.state === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      await apiRequest(`/resources/${resource._id}`, {
        method: 'PATCH',
        body: { state: nextState },
      });
      showToast(
        nextState === 'PAUSED' ? 'Listing paused' : 'Listing is now active',
        'success'
      );
      await loadResource();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    setActionLoading(true);
    try {
      await apiRequest(`/resources/${resource._id}`, { method: 'DELETE' });
      showToast('Listing deleted', 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
      setDeleteOpen(false);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-6 w-32 bg-stone-200 rounded" />
        <div className="h-64 bg-stone-200 rounded-3xl" />
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center max-w-md mx-auto">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h2 className="font-display text-xl font-bold mb-2">Item unavailable</h2>
        <p className="text-sm text-stone-600 mb-5">{error || 'This listing could not be found.'}</p>
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white"
        >
          Back to Explore
        </Link>
      </div>
    );
  }

  const meta = getCategoryMeta(resource.category);
  const Icon = meta.icon;
  const isOwner = user && String(user._id) === String(resource.ownerId);

  return (
    <div className="space-y-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-[#161B18]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore</span>
      </Link>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Item Showcase & Details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-xs">
            <div className="h-64 sm:h-80 w-full relative">
              {resource.imageUrl ? (
                <img
                  src={resource.imageUrl}
                  alt={resource.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className={`w-full h-full bg-gradient-to-br ${meta.gradient} flex items-center justify-center`}
                >
                  <Icon className="w-20 h-20 text-white/90" />
                </div>
              )}

              <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-[#161B18] shadow-xs">
                {resource.availability?.label}
              </span>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${meta.badgeBg}`}
                >
                  {resource.category}
                </span>
                <span className="text-xs font-semibold text-stone-500">
                  Condition: <strong className="text-[#161B18]">{resource.condition}</strong>
                </span>
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#161B18] mb-2">
                  {resource.title}
                </h1>
                <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
                  {resource.description}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200/70">
                  <p className="text-[11px] font-semibold uppercase text-stone-500">Est. Value</p>
                  <p className="font-display font-bold text-base mt-0.5">
                    {formatINR(resource.estimatedValue)}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200/70">
                  <p className="text-[11px] font-semibold uppercase text-stone-500">Max Borrow</p>
                  <p className="font-display font-bold text-base mt-0.5">
                    {resource.maxDays} days
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-stone-200/70">
                  <p className="text-[11px] font-semibold uppercase text-stone-500">Pickup</p>
                  <p className="font-semibold text-xs mt-1 flex items-center gap-1 text-[#161B18]">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">{resource.pickupLocation}</span>
                  </p>
                </div>
              </div>

              {resource.tags?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Tag className="w-3.5 h-3.5 text-stone-400" />
                  {resource.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-lg bg-stone-100 text-stone-600 text-xs font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Booked Dates */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
            <h2 className="font-display font-bold text-base mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span>Booked dates</span>
            </h2>
            {resource.bookedRanges?.length > 0 ? (
              <div className="space-y-2">
                {resource.bookedRanges.map((b) => (
                  <div
                    key={b._id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs font-semibold text-amber-900"
                  >
                    <span>
                      {b.startDate} → {b.dueDate}
                    </span>
                    <span className="uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-full bg-white border border-amber-200">
                      {b.status === 'RETURN_PENDING' ? 'Returning' : 'Booked'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-500">
                No upcoming bookings—pick any dates starting today!
              </p>
            )}
          </div>
        </div>

        {/* Right: Owner Card & Action Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* Owner Trust Card */}
          {resource.owner && (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs">
              <div className="flex items-center gap-4">
                <TrustRing score={resource.owner.trust?.score || 0} />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/profile/${resource.owner._id}`}
                    className="font-display font-bold text-lg text-[#161B18] hover:text-emerald-700 block truncate"
                  >
                    {resource.owner.name}
                  </Link>
                  <p className="text-xs text-stone-500 truncate mb-2">
                    {resource.owner.community} · {resource.owner.location}
                  </p>
                  <TrustBadge trust={resource.owner.trust} />
                </div>
              </div>
              {resource.owner.bio && (
                <p className="text-xs text-stone-600 mt-4 pt-4 border-t border-stone-100 leading-relaxed">
                  {resource.owner.bio}
                </p>
              )}
              {resource.owner.email && (
                <div className="mt-3 pt-3 border-t border-stone-100 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{resource.owner.email}</span>
                </div>
              )}
            </div>
          )}

          {/* Owner Controls OR Borrow Form */}
          {isOwner ? (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs space-y-3">
              <h2 className="font-display font-bold text-lg">Manage your listing</h2>
              <p className="text-xs text-stone-500">
                Edit details, pause new requests, or remove this item.
              </p>
              <div className="grid gap-2.5 pt-2">
                <Link
                  to={`/resources/${resource._id}/edit`}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit listing</span>
                </Link>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  disabled={actionLoading}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  {resource.state === 'PAUSED' ? (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span>Resume listing</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-4 h-4" />
                      <span>Pause listing</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  disabled={actionLoading}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete listing</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs">
              <h2 className="font-display font-bold text-lg mb-1">Request to borrow</h2>
              <p className="text-xs text-stone-500 mb-4">
                Free community lending · Up to {resource.maxDays} days
              </p>

              {resource.myActiveRequest && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                  <div>
                    <p className="font-bold">
                      You have an active request ({resource.myActiveRequest.status})
                    </p>
                    <p className="mt-0.5">
                      {resource.myActiveRequest.startDate} → {resource.myActiveRequest.dueDate}.{' '}
                      <Link to="/dashboard" className="underline font-semibold">
                        Manage in Dashboard
                      </Link>
                    </p>
                  </div>
                </div>
              )}

              {resource.state === 'PAUSED' ? (
                <div className="p-4 rounded-xl bg-stone-100 text-stone-600 text-sm font-medium">
                  This listing is currently paused by the owner and cannot accept requests.
                </div>
              ) : !user ? (
                <div className="space-y-3">
                  <p className="text-sm text-stone-600">
                    Log in or create an account to request these dates.
                  </p>
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="block w-full text-center py-3 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    Log in to request
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleBorrow} className="space-y-4">
                  {formError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="req-start" className="block text-xs font-semibold mb-1">
                        Start date
                      </label>
                      <input
                        id="req-start"
                        type="date"
                        min={today}
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          if (dueDate < e.target.value) setDueDate(e.target.value);
                        }}
                        className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="req-due" className="block text-xs font-semibold mb-1">
                        Return date
                      </label>
                      <input
                        id="req-due"
                        type="date"
                        min={startDate}
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="req-msg" className="block text-xs font-semibold mb-1">
                      Message to {resource.owner?.name} (optional)
                    </label>
                    <textarea
                      id="req-msg"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Briefly share what you need it for and when you can pick it up..."
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Sending request...' : 'Send borrow request'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={deleteOpen}
        title="Delete this listing?"
        description="This will remove the listing from Explore and automatically decline any pending requests. Active approved loans must be returned first."
        confirmLabel="Delete listing"
        danger
        loading={actionLoading}
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}
