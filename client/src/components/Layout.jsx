import { NavLink, Link, useNavigate } from 'react-router';
import {
  Compass,
  LayoutDashboard,
  PlusCircle,
  BarChart3,
  User,
  LogOut,
  Share2,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { TrustBadge } from './TrustBadge.jsx';

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { to: '/explore', label: 'Explore', icon: Compass },
    ...(user
      ? [
          { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/resources/new', label: 'Add Item', icon: PlusCircle },
        ]
      : []),
    { to: '/impact', label: 'Impact', icon: BarChart3 },
    ...(user ? [{ to: `/profile/${user._id}`, label: 'Profile', icon: User }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#161B18] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-stone-200/80 z-30">
        <div className="p-5 border-b border-stone-100">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-[#161B18] block leading-none">
                ShareSphere
              </span>
              <span className="text-[11px] text-stone-500 font-medium">
                Community Lending
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-[#161B18]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-100">
          {user ? (
            <div className="space-y-3">
              <Link
                to={`/profile/${user._id}`}
                className="block p-3 rounded-xl bg-[#FAF8F5] border border-stone-200/70 hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-sm font-bold text-[#161B18] truncate">{user.name}</p>
                </div>
                <p className="text-xs text-stone-500 truncate mb-2">{user.community}</p>
                {user.trust && <TrustBadge trust={user.trust} />}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Link
                to="/login"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Log in</span>
              </Link>
              <Link
                to="/register"
                className="w-full block text-center px-4 py-2 rounded-xl text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors"
              >
                Create account
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-stone-200/80 px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
            <Share2 className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-base text-[#161B18]">ShareSphere</span>
        </Link>
        {user ? (
          <div className="flex items-center gap-2">
            {user.trust && <TrustBadge trust={user.trust} compact />}
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 cursor-pointer"
              aria-label="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white"
          >
            Log in
          </Link>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-10 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200/90 flex items-center justify-around px-1 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                  isActive ? 'text-emerald-700 bg-emerald-50' : 'text-stone-500'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
