import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Eye, EyeOff, Share2, ShieldCheck, Sparkles, Repeat } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    if (!email.trim()) errs.email = 'Email is required';
    if (!password) errs.password = 'Password is required';
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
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
      navigate(redirectTo, { replace: true });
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
            Welcome back to your sharing circle.
          </h1>
          <p className="text-stone-300 text-sm sm:text-base max-w-md leading-relaxed mb-8">
            Manage borrow requests, confirm returns, and discover tools, cameras, and books
            right in your hostel or apartment block.
          </p>

          <div className="space-y-4 max-w-md">
            {[
              { icon: ShieldCheck, text: 'Verified Trust Scores based on real on-time returns' },
              { icon: Repeat, text: 'Zero double-booking with conflict-safe date reservations' },
              { icon: Sparkles, text: 'Smart Need Matcher finds available gear in seconds' },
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
          <h2 className="font-display text-2xl font-bold mb-1">Log in</h2>
          <p className="text-sm text-stone-500 mb-6">
            New to ShareSphere?{' '}
            <Link to="/register" className="text-emerald-700 font-semibold hover:underline">
              Create an account
            </Link>
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {fieldErrors.email && (
                <p className="text-xs text-rose-600 mt-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-stone-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
              One-click demo accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { email: 'aisha@sharesphere.demo', label: 'Aisha' },
                { email: 'rahul@sharesphere.demo', label: 'Rahul' },
                { email: 'meera@sharesphere.demo', label: 'Meera' },
              ].map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => handleDemo(d.email, d.label)}
                  disabled={loading}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-emerald-50 hover:text-emerald-800 border border-stone-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
