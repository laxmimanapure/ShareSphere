import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Eye, EyeOff, Share2, ShieldCheck, Users, IndianRupee } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function RegisterPage() {
  const { register, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    community: '',
    location: '',
    bio: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const update = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters';
    if (!form.email.includes('@')) errs.email = 'Valid email is required';
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (form.community.trim().length < 2) errs.community = 'Community or hostel name is required';
    if (form.location.trim().length < 2) errs.location = 'Block / flat / room is required';

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      const user = await register(form);
      showToast(`Welcome to ShareSphere, ${user.name}!`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
      if (err.fields) setFieldErrors(err.fields);
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (demoEmail, label) => {
    setError('');
    setLoading(true);
    try {
      await demoLogin(demoEmail);
      showToast(`Signed in as ${label}`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] grid lg:grid-cols-2">
      {/* Brand Panel */}
      <div className="bg-[#161B18] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5 mb-12">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl">ShareSphere</span>
          </Link>

          <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mb-4">
            Save money, cut clutter, and meet neighbours.
          </h1>
          <p className="text-stone-300 text-sm sm:text-base max-w-md leading-relaxed mb-8">
            Join students and residents sharing thousands of rupees worth of everyday tools,
            electronics, and study gear.
          </p>

          <div className="space-y-4 max-w-md">
            {[
              { icon: IndianRupee, text: 'Borrow high-value items instead of buying them for one weekend' },
              { icon: Users, text: 'Built around your exact hostel, campus, or apartment community' },
              { icon: ShieldCheck, text: 'Earn Trust badges as you complete verified exchanges' },
            ].map((point, idx) => (
              <div key={idx} className="flex items-center gap-3 text-sm text-stone-200">
                <point.icon className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{point.text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-stone-400 mt-10">
          ShareSphere · Campus & Neighbourhood Resource Sharing
        </p>
      </div>

      {/* Form Panel */}
      <div className="p-6 sm:p-12 lg:p-16 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 shadow-xs">
          <h2 className="font-display text-2xl font-bold mb-1">Create account</h2>
          <p className="text-sm text-stone-500 mb-6">
            Already have an account?{' '}
            <Link to="/login" className="text-emerald-700 font-semibold hover:underline">
              Log in
            </Link>
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            <div>
              <label htmlFor="reg-name" className="block text-sm font-semibold mb-1">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="e.g. Ananya Rao"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {fieldErrors.name && <p className="text-xs text-rose-600 mt-1">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-semibold mb-1">
                Email address
              </label>
              <input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {fieldErrors.email && <p className="text-xs text-rose-600 mt-1">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-semibold mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-rose-600 mt-1">{fieldErrors.password}</p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-community" className="block text-sm font-semibold mb-1">
                  Community / Hostel
                </label>
                <input
                  id="reg-community"
                  type="text"
                  value={form.community}
                  onChange={(e) => update('community', e.target.value)}
                  placeholder="e.g. North Campus"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {fieldErrors.community && (
                  <p className="text-xs text-rose-600 mt-1">{fieldErrors.community}</p>
                )}
              </div>
              <div>
                <label htmlFor="reg-location" className="block text-sm font-semibold mb-1">
                  Block / Flat / Room
                </label>
                <input
                  id="reg-location"
                  type="text"
                  value={form.location}
                  onChange={(e) => update('location', e.target.value)}
                  placeholder="e.g. Block B, 204"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                {fieldErrors.location && (
                  <p className="text-xs text-rose-600 mt-1">{fieldErrors.location}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reg-bio" className="block text-sm font-semibold mb-1">
                Short bio (optional)
              </label>
              <input
                id="reg-bio"
                type="text"
                value={form.bio}
                onChange={(e) => update('bio', e.target.value)}
                placeholder="What do you study or enjoy sharing?"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-stone-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2.5">
              Or try a demo account
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemo('aisha@sharesphere.demo', 'Aisha')}
                disabled={loading}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-emerald-50 hover:text-emerald-800 border border-stone-200 cursor-pointer"
              >
                Try as Aisha
              </button>
              <button
                type="button"
                onClick={() => handleDemo('rahul@sharesphere.demo', 'Rahul')}
                disabled={loading}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-emerald-50 hover:text-emerald-800 border border-stone-200 cursor-pointer"
              >
                Try as Rahul
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
