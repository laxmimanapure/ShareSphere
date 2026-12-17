import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  AlertCircle,
  Check,
  X,
  RotateCcw,
  Star,
  Plus,
  Clock,
  ChevronDown,
  ChevronUp,
  Edit3,
  Trash2,
  PauseCircle,
  PlayCircle,
  Inbox,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { RatingModal } from '../components/RatingModal.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { formatINR } from '../utils/categories.js';

export function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('borrowing');
  const [data, setData] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [expandedTimeline, setExpandedTimeline] = useState({});

  const [ratingTarget, setRatingTarget] = useState(null);
  const [ratingLoading, setRatingLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [dashRes, mineRes] = await Promise.all([
        apiRequest('/dashboard'),
        apiRequest('/resources/mine'),
      ]);
      setData(dashRes);
      setMyListings(mineRes.resources || []);
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user?._id) {
      setData(null);
      setMyListings([]);
      return;
    }
    setData(null);
    setMyListings([]);
    loadAll();
  }, [user?._id]);

  useEffect(() => {
    const onFocus = () => {
      if (user?._id) {
        loadAll();
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [user?._id]);

  const runAction = async (requestId, action, successMsg) => {
    setBusyId(requestId);
    try {
      await apiRequest(`/requests/${requestId}/${action}`, {
        method: 'PATCH',
        body: {},
      });
      showToast(successMsg, 'success');
      await Promise.all([loadAll(), refreshUser()]);
    } catch (err) {
      showToast(err.message || 'Action failed', 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleRateSubmit = async ({ score, comment }) => {
    if (!ratingTarget) return;
    setRatingLoading(true);
    try {
      await apiRequest(`/requests/${ratingTarget._id}/rating`, {
        method: 'POST',
        body: { score, comment },
      });
      showToast('Thank you for your rating!', 'success');
      setRatingTarget(null);
      await Promise.all([loadAll(), refreshUser()]);
    } catch (err) {
      showToast(err.message || 'Could not submit rating', 'error');
    } finally {
      setRatingLoading(false);
    }
  };

  const handleTogglePause = async (item) => {
    setBusyId(item._id);
    try {
      const nextState = item.state === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      await apiRequest(`/resources/${item._id}`, {
        method: 'PATCH',
        body: { state: nextState },
      });
      showToast(nextState === 'PAUSED' ? 'Listing paused' : 'Listing resumed', 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteListing = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await apiRequest(`/resources/${deleteTarget._id}`, { method: 'DELETE' });
      showToast('Listing deleted', 'success');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const toggleTimeline = (id) =>
    setExpandedTimeline((prev) => ({ ...prev, [id]: !prev[id] }));

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-56 bg-stone-200 rounded animate-pulse" />
        <ListSkeleton rows={4} />
      </div>
    );
  }

  const today = data?.today || '';
  const counts = data?.counts || {};
  const needsAction = data?.needsAction || [];
  const borrowing = data?.borrowing || [];
  const lending = data?.lending || [];

  const renderRequestCard = (reqItem, role) => {
    const isBusy = busyId === reqItem._id;
    const otherParty = role === 'borrowing' ? reqItem.owner : reqItem.borrower;
    const showTimeline = Boolean(expandedTimeline[reqItem._id]);

    // Valid actions strictly per Business Rule 7 & 8
    const isActualOwner = String(reqItem.owner?._id || '') === String(user?._id || '');
    const isActualBorrower = String(reqItem.borrower?._id || '') === String(user?._id || '');
    const canApproveReject = role === 'lending' && isActualOwner && reqItem.status === 'PENDING';
    const canConfirmReturn =
      role === 'lending' &&
      isActualOwner &&
      (reqItem.status === 'RETURN_PENDING' ||
        (reqItem.status === 'APPROVED' && today >= reqItem.startDate));
    const canCancel =
      role === 'borrowing' &&
      isActualBorrower &&
      (reqItem.status === 'PENDING' ||
        (reqItem.status === 'APPROVED' && today < reqItem.startDate));
    const canMarkReturned =
      role === 'borrowing' &&
      isActualBorrower &&
      reqItem.status === 'APPROVED' &&
      today >= reqItem.startDate;
    const canRate = reqItem.status === 'RETURNED' && !reqItem.myRating;

    return (
      <div
        key={reqItem._id}
        className={`bg-white rounded-2xl border p-5 shadow-xs space-y-4 ${
          reqItem.isOverdue ? 'border-rose-300 bg-rose-50/20' : 'border-stone-200/80'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={`/resources/${reqItem.resourceId?._id}`}
                className="font-display font-bold text-lg text-[#161B18] hover:text-emerald-700"
              >
                {reqItem.resourceId?.title || 'Item'}
              </Link>
              <StatusBadge status={reqItem.status} isOverdue={reqItem.isOverdue} />
            </div>

            <p className="text-xs text-stone-600">
              {role === 'borrowing' ? 'Owner: ' : 'Borrower: '}
              {otherParty ? (
                <Link
                  to={`/profile/${otherParty._id}`}
                  className="font-semibold text-[#161B18] hover:text-emerald-700 underline decoration-stone-300"
                >
                  {otherParty.name}
                </Link>
              ) : (
                'Member'
              )}
              {otherParty?.email && (
                <span className="text-emerald-800 font-medium"> · {otherParty.email}</span>
              )}
            </p>

            <p className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-stone-400" />
              <span>
                {reqItem.startDate} → {reqItem.dueDate}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canApproveReject && (
              <>
                <button
                  type="button"
                  onClick={() => runAction(reqItem._id, 'approve', 'Request approved!')}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => runAction(reqItem._id, 'reject', 'Request declined')}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Decline</span>
                </button>
              </>
            )}

            {canMarkReturned && (
              <button
                type="button"
                onClick={() =>
                  runAction(reqItem._id, 'mark-returned', 'Marked as returned! Waiting for owner confirmation.')
                }
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-700 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Mark returned</span>
              </button>
            )}

            {canConfirmReturn && (
              <button
                type="button"
                onClick={() =>
                  runAction(reqItem._id, 'confirm-return', 'Return confirmed! Exchange complete.')
                }
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm return</span>
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                onClick={() => runAction(reqItem._id, 'cancel', 'Request cancelled')}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-stone-100 text-stone-700 hover:bg-stone-200 cursor-pointer disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}

            {canRate && (
              <button
                type="button"
                onClick={() => setRatingTarget(reqItem)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-400 text-[#161B18] hover:bg-amber-300 cursor-pointer"
              >
                <Star className="w-3.5 h-3.5" />
                <span>Rate exchange</span>
              </button>
            )}

            {reqItem.myRating && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-700">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                Rated {reqItem.myRating.score}/5
              </span>
            )}
          </div>
        </div>

        {(reqItem.message || reqItem.decisionNote) && (
          <div className="text-xs text-stone-600 bg-[#FAF8F5] rounded-xl p-3 space-y-1 border border-stone-100">
            {reqItem.message && (
              <p>
                <strong className="text-stone-800">Note:</strong> {reqItem.message}
              </p>
            )}
            {reqItem.decisionNote && (
              <p>
                <strong className="text-stone-800">Owner response:</strong> {reqItem.decisionNote}
              </p>
            )}
          </div>
        )}

        {/* Status Timeline */}
        {reqItem.events?.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => toggleTimeline(reqItem._id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-[#161B18] cursor-pointer"
            >
              {showTimeline ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>Activity timeline ({reqItem.events.length})</span>
            </button>

            {showTimeline && (
              <ol className="mt-3 ml-2 border-l-2 border-stone-200 pl-4 space-y-2.5">
                {reqItem.events.map((ev) => (
                  <li key={ev._id} className="relative text-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 absolute -left-[21px] top-1.5" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#161B18]">{ev.status}</span>
                      <span className="text-stone-500">
                        by {ev.actorId?.name || 'Member'} ·{' '}
                        {new Date(ev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {ev.note && <p className="text-stone-600 mt-0.5">{ev.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
            Hello, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-stone-600">
            Track your active borrows, lending requests, and listings.
          </p>
        </div>
        <Link
          to="/resources/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add item</span>
        </Link>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4">
          <p className="text-xs font-semibold text-stone-500">Needs action</p>
          <p className="font-display text-2xl font-extrabold text-amber-600 mt-1">
            {counts.needsAction || 0}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4">
          <p className="text-xs font-semibold text-stone-500">Active borrows</p>
          <p className="font-display text-2xl font-extrabold text-[#161B18] mt-1">
            {counts.borrowingActive || 0}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4">
          <p className="text-xs font-semibold text-stone-500">Lending out</p>
          <p className="font-display text-2xl font-extrabold text-emerald-700 mt-1">
            {counts.lendingActive || 0}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4">
          <p className="text-xs font-semibold text-stone-500">My listings</p>
          <p className="font-display text-2xl font-extrabold text-[#161B18] mt-1">
            {counts.myListings || 0}
          </p>
        </div>
      </div>

      {/* Needs Action Panel */}
      {needsAction.length > 0 && (
        <section className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-display font-bold text-base">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <span>Needs your attention ({needsAction.length})</span>
          </div>
          <div className="grid gap-2.5">
            {needsAction.map((item, idx) => (
              <div
                key={`${item.request._id}-${idx}`}
                className="bg-white rounded-xl border border-amber-200/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <span className="text-sm font-medium text-[#161B18]">{item.label}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {item.type === 'APPROVE_REQUEST' &&
                    String(item.request.owner?._id || '') === String(user?._id || '') &&
                    item.request.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => runAction(item.request._id, 'approve', 'Request approved!')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(item.request._id, 'reject', 'Request declined')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-pointer"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {item.type === 'CONFIRM_RETURN' &&
                    String(item.request.owner?._id || '') === String(user?._id || '') && (
                    <button
                      type="button"
                      onClick={() => runAction(item.request._id, 'confirm-return', 'Return confirmed!')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Confirm return
                    </button>
                  )}
                  {item.type === 'OVERDUE_RETURN' &&
                    String(item.request.borrower?._id || '') === String(user?._id || '') && (
                    <button
                      type="button"
                      onClick={() => runAction(item.request._id, 'mark-returned', 'Marked as returned!')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                    >
                      Mark returned now
                    </button>
                  )}
                  {(item.type === 'RATE_BORROWER' || item.type === 'RATE_OWNER') && (
                    <button
                      type="button"
                      onClick={() => setRatingTarget(item.request)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-[#161B18] hover:bg-amber-300 cursor-pointer"
                    >
                      Rate now
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 overflow-x-auto">
        {[
          { id: 'borrowing', label: `Borrowing (${borrowing.length})` },
          { id: 'lending', label: `Lending (${lending.length})` },
          { id: 'listings', label: `My listings (${myListings.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-emerald-600 text-emerald-800'
                : 'border-transparent text-stone-500 hover:text-[#161B18]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'borrowing' && (
        <div className="space-y-4">
          {borrowing.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No borrow requests yet"
              description="Explore what your neighbours are sharing and request an item."
              action={
                <Link
                  to="/explore"
                  className="inline-block px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white"
                >
                  Explore items
                </Link>
              }
            />
          ) : (
            borrowing.map((r) => renderRequestCard(r, 'borrowing'))
          )}
        </div>
      )}

      {tab === 'lending' && (
        <div className="space-y-4">
          {lending.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No incoming lending requests"
              description="When someone requests one of your listed items, you can approve or decline it here."
            />
          ) : (
            lending.map((r) => renderRequestCard(r, 'lending'))
          )}
        </div>
      )}

      {tab === 'listings' && (
        <div className="space-y-3">
          {myListings.length === 0 ? (
            <EmptyState
              icon={Plus}
              title="You haven’t listed any items"
              description="Share a camera, tool, textbook, or kitchen gadget sitting idle."
              action={
                <Link
                  to="/resources/new"
                  className="inline-block px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white"
                >
                  Add your first item
                </Link>
              }
            />
          ) : (
            myListings.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-stone-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/resources/${item._id}`}
                      className="font-display font-bold text-base text-[#161B18] hover:text-emerald-700"
                    >
                      {item.title}
                    </Link>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-700">
                      {item.availability?.label}
                    </span>
                    {item.pendingCount > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                        {item.pendingCount} pending
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500">
                    {item.category} · {formatINR(item.estimatedValue)} · Max {item.maxDays}d ·{' '}
                    {item.pickupLocation}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/resources/${item._id}/edit`}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleTogglePause(item)}
                    disabled={busyId === item._id}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 cursor-pointer"
                  >
                    {item.state === 'PAUSED' ? (
                      <>
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <RatingModal
        open={Boolean(ratingTarget)}
        title={ratingTarget?.resourceId?.title || ''}
        loading={ratingLoading}
        onSubmit={handleRateSubmit}
        onClose={() => setRatingTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete listing?"
        description={`Remove "${deleteTarget?.title}"? Pending requests will be declined. Active approved loans must be returned first.`}
        confirmLabel="Delete"
        danger
        loading={deleteLoading}
        onConfirm={handleDeleteListing}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
