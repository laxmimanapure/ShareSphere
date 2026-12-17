import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Mail, MapPin, Star, Edit3, Check } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { TrustBadge, TrustRing } from '../components/TrustBadge.jsx';
import { ResourceCard } from '../components/ResourceCard.jsx';

export function ProfilePage() {
  const { id } = useParams();
  const { user: currentUser, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', community: '', location: '', bio: '' });
  const [saving, setSaving] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/users/${id}`);
      setProfile(res.user);
      setListings(res.listings || []);
      setRatings(res.ratings || []);
      setForm({
        name: res.user.name || '',
        community: res.user.community || '',
        location: res.user.location || '',
        bio: res.user.bio || '',
      });
    } catch (err) {
      setError(err.message || 'Member not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [id]);

  const isSelf = currentUser && profile && String(currentUser._id) === String(profile._id);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/users/me', { method: 'PATCH', body: form });
      showToast('Profile updated!', 'success');
      setEditing(false);
      await Promise.all([loadProfile(), refreshUser()]);
    } catch (err) {
      showToast(err.message || 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 bg-stone-200/70 rounded-3xl animate-pulse" />;
  }

  if (error || !profile) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center">
        <p className="font-display font-bold text-lg">{error || 'Profile not found'}</p>
      </div>
    );
  }

  const bd = profile.trust?.breakdown || {};

  return (
    <div className="space-y-8">
      {/* Header & Trust Breakdown */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 shadow-xs grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <TrustRing score={profile.trust?.score || 0} size={88} />
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
                {profile.name}
              </h1>
              <TrustBadge trust={profile.trust} />
            </div>
            <p className="text-sm text-stone-600 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {profile.community} · {profile.location}
              </span>
            </p>
            {profile.email && (
              <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>{profile.email}</span>
              </p>
            )}
            {profile.bio && (
              <p className="text-sm text-stone-600 pt-1 leading-relaxed">{profile.bio}</p>
            )}
          </div>
        </div>

        {/* Trust Breakdown */}
        <div className="lg:col-span-5 grid grid-cols-3 gap-3 bg-[#FAF8F5] rounded-2xl p-4 border border-stone-200/70">
          <div>
            <p className="text-[11px] font-semibold uppercase text-stone-500">Avg Rating</p>
            <p className="font-display font-bold text-lg mt-0.5">
              {bd.ratingAvg ? `${bd.ratingAvg}★` : '—'}
            </p>
            <p className="text-[11px] text-stone-500">{bd.ratingCount || 0} reviews</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-stone-500">On-Time</p>
            <p className="font-display font-bold text-lg mt-0.5">{bd.onTimeRate ?? 100}%</p>
            <p className="text-[11px] text-stone-500">
              {bd.onTimeReturns || 0}/{bd.returnedBorrows || 0} borrows
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-stone-500">Exchanges</p>
            <p className="font-display font-bold text-lg mt-0.5">
              {bd.completedExchanges || 0}
            </p>
            <p className="text-[11px] text-stone-500">completed</p>
          </div>
        </div>
      </div>

      {/* Edit Own Profile */}
      {isSelf && (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base">Your profile details</h2>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{editing ? 'Cancel' : 'Edit profile'}</span>
            </button>
          </div>

          {editing && (
            <form onSubmit={handleSave} className="mt-4 grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Community / Hostel</label>
                <input
                  type="text"
                  value={form.community}
                  onChange={(e) => setForm((p) => ({ ...p, community: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Block / Flat / Room</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Bio</label>
                <input
                  type="text"
                  value={form.bio}
                  onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save changes'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Listings */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">
          Shared listings ({listings.length})
        </h2>
        {listings.length === 0 ? (
          <p className="text-sm text-stone-500">No active listings right now.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map((item) => (
              <ResourceCard
                key={item._id}
                resource={{ ...item, owner: profile }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Reviews */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold">
          Community reviews ({ratings.length})
        </h2>
        {ratings.length === 0 ? (
          <p className="text-sm text-stone-500">No reviews yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {ratings.map((rt) => (
              <div
                key={rt._id}
                className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#161B18]">
                    {rt.rater?.name || 'Member'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {rt.score}/5
                  </span>
                </div>
                {rt.resourceTitle && (
                  <p className="text-[11px] font-medium text-emerald-700">
                    For: {rt.resourceTitle}
                  </p>
                )}
                {rt.comment && (
                  <p className="text-sm text-stone-600 leading-relaxed">{rt.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
