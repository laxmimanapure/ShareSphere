import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  Share2,
  ArrowRight,
  ShieldCheck,
  Clock,
  Sparkles,
  CheckCircle2,
  Users,
  Package,
  IndianRupee,
  Repeat,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORIES, getCategoryMeta, formatINR } from '../utils/categories.js';
import { ResourceCard } from '../components/ResourceCard.jsx';

export function LandingPage() {
  const { user, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [demoLoading, setDemoLoading] = useState('');

  useEffect(() => {
    apiRequest('/public-stats')
      .then(setStats)
      .catch(() => {});
    apiRequest('/resources?limit=3&availability=available')
      .then((res) => setFeatured(res.resources || []))
      .catch(() => {});
  }, []);

  const handleDemoLogin = async (email, name) => {
    setDemoLoading(email);
    try {
      await demoLogin(email);
      showToast(`Signed in as ${name}`, 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(err.message || 'Demo login failed', 'error');
    } finally {
      setDemoLoading('');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#161B18]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-stone-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Share2 className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">ShareSphere</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-stone-600">
            <a href="#how-it-works" className="hover:text-[#161B18] transition-colors">
              How it works
            </a>
            <a href="#categories" className="hover:text-[#161B18] transition-colors">
              Categories
            </a>
            <Link to="/explore" className="hover:text-[#161B18] transition-colors">
              Explore
            </Link>
            <Link to="/impact" className="hover:text-[#161B18] transition-colors">
              Impact
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-200/60 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Built for hostels, campuses & neighbourhood blocks</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-[#161B18]">
              Borrow what you need.{' '}
              <span className="text-emerald-700">Share what sits idle.</span>
            </h1>

            <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
              From DSLR cameras and power drills to textbooks and air fryers—connect with
              verified students and neighbours, track returns cleanly, and build real community
              trust.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm"
              >
                <span>Browse items</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={user ? '/resources/new' : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold bg-white border border-stone-300 text-[#161B18] hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors"
              >
                <span>Share an item</span>
              </Link>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2.5">
                Instant interactive demo
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDemoLogin('aisha@sharesphere.demo', 'Aisha')}
                  disabled={Boolean(demoLoading)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {demoLoading === 'aisha@sharesphere.demo' ? 'Signing in...' : 'Try as Aisha (Borrower & Student)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoLogin('rahul@sharesphere.demo', 'Rahul')}
                  disabled={Boolean(demoLoading)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {demoLoading === 'rahul@sharesphere.demo' ? 'Signing in...' : 'Try as Rahul (Lender & Resident)'}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Layered Preview of Real Resource Cards */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-6 relative"
          >
            <div className="grid sm:grid-cols-2 gap-4 relative z-10">
              {featured.length > 0 ? (
                featured.slice(0, 2).map((item, idx) => (
                  <div key={item._id} className={idx === 1 ? 'sm:translate-y-6' : ''}>
                    <ResourceCard resource={item} />
                  </div>
                ))
              ) : (
                <div className="sm:col-span-2 bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
                  Live community items load here as soon as the database is connected.
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Community Stats */}
      <section className="border-y border-stone-200/80 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-[#161B18]">
                {stats ? stats.itemsCount : '—'}
              </p>
              <p className="text-xs font-medium text-stone-500">Items listed</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Repeat className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-[#161B18]">
                {stats ? stats.loansCount : '—'}
              </p>
              <p className="text-xs font-medium text-stone-500">Loans completed & active</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-[#161B18]">
                {stats ? stats.membersCount : '—'}
              </p>
              <p className="text-xs font-medium text-stone-500">Verified neighbours</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display text-2xl font-extrabold text-[#161B18]">
                {stats ? formatINR(stats.valueShared) : '—'}
              </p>
              <p className="text-xs font-medium text-stone-500">Community value shared</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold mb-3">
            How ShareSphere works
          </h2>
          <p className="text-stone-600 text-sm sm:text-base">
            Three clear steps with conflict-free date reservations and mutual accountability.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Discover nearby gear',
              desc: 'Search by keyword, filter by category and availability, or describe your need to our smart Need Matcher.',
            },
            {
              step: '02',
              title: 'Request exact dates',
              desc: 'Pick your start and return dates. Overlapping bookings are automatically blocked so nobody double-books.',
            },
            {
              step: '03',
              title: 'Return & build trust',
              desc: 'Mark items returned, confirm handovers, and rate each other to earn Star and Trusted community badges.',
            },
          ].map((s) => (
            <div
              key={s.step}
              className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs"
            >
              <span className="inline-block font-display text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-4">
                Step {s.step}
              </span>
              <h3 className="font-display text-xl font-bold mb-2">{s.title}</h3>
              <p className="text-sm text-stone-600 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Category Grid */}
      <section id="categories" className="bg-white border-y border-stone-200/80 py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold mb-2">
                Explore by category
              </h2>
              <p className="text-stone-600 text-sm sm:text-base">
                Jump straight into what your hostel or apartment block is sharing today.
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800"
            >
              <span>View all items</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {CATEGORIES.map((cat) => {
              const meta = getCategoryMeta(cat);
              const Icon = meta.icon;
              return (
                <Link
                  key={cat}
                  to={`/explore?category=${encodeURIComponent(cat)}`}
                  className="group p-5 rounded-2xl bg-[#FAF8F5] border border-stone-200/80 hover:border-emerald-400 hover:bg-white transition-all"
                >
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.gradient} text-white flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base mb-1">{cat}</h3>
                  <p className="text-xs text-stone-500 leading-relaxed">{meta.description}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust & Safety */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="bg-[#161B18] text-white rounded-3xl p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Transparent Trust Score (0–100)</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
              Lend with confidence, every single time.
            </h2>
            <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
              Every member’s Trust Score is computed live from verified exchange ratings,
              on-time return history, and completed handovers. Emails stay private until a
              loan is approved.
            </p>
          </div>
          <div className="lg:col-span-5 grid gap-3">
            {[
              { icon: CheckCircle2, text: 'Two-sided ratings after every confirmed return' },
              { icon: Clock, text: 'Automatic overdue tracking & return reminders' },
              { icon: ShieldCheck, text: 'Conflict-safe reservations with zero double-booking' },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/10 border border-white/10 text-sm font-medium"
              >
                <item.icon className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA & Footer */}
      <footer className="border-t border-stone-200/80 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl font-extrabold mb-1">
              Ready to borrow smarter?
            </h3>
            <p className="text-sm text-stone-600">
              Join your campus or neighbourhood sharing circle in under a minute.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/explore"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-stone-300 hover:bg-stone-50"
            >
              Explore items
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Get started
            </Link>
          </div>
        </div>
        <div className="border-t border-stone-100 py-5 text-center text-xs text-stone-500">
          ShareSphere · Built for students & local communities
        </div>
      </footer>
    </div>
  );
}
