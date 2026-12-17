import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import { Package, Repeat, Users, IndianRupee, Trophy } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatINR } from '../utils/categories.js';
import { TrustBadge } from '../components/TrustBadge.jsx';

export function ImpactPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/impact')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-9 w-56 bg-stone-200 rounded" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-stone-200 rounded-2xl" />
          ))}
        </div>
        <div className="h-72 bg-stone-200 rounded-3xl" />
      </div>
    );
  }

  const { summary, categoryBreakdown, monthlyTrend, topLenders } = data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">Community Impact</h1>
        <p className="text-sm text-stone-600">
          Real savings, circular reuse, and top contributors across ShareSphere.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Items Shared', value: summary.itemsCount, icon: Package, color: 'text-emerald-700 bg-emerald-50' },
          { label: 'Total Loans', value: summary.loansCount, icon: Repeat, color: 'text-amber-700 bg-amber-50' },
          { label: 'Active Members', value: summary.membersCount, icon: Users, color: 'text-teal-700 bg-teal-50' },
          { label: 'Value Shared', value: formatINR(summary.valueShared), icon: IndianRupee, color: 'text-emerald-700 bg-emerald-50' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${kpi.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="font-display text-2xl font-extrabold text-[#161B18]">{kpi.value}</p>
              <p className="text-xs font-medium text-stone-500 mt-0.5">{kpi.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs">
          <h2 className="font-display font-bold text-lg mb-4">Items & Loans by Category</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} margin={{ top: 10, right: 10, left: -16, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#57534E' }}
                  interval={0}
                  angle={-22}
                  textAnchor="end"
                  height={55}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#57534E' }} />
                <Tooltip />
                <Bar dataKey="items" name="Listed items" fill="#059669" radius={[6, 6, 0, 0]} />
                <Bar dataKey="loans" name="Loans" fill="#D97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs">
          <h2 className="font-display font-bold text-lg mb-4">Monthly Lending Trend</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -16, bottom: 10 }}>
                <defs>
                  <linearGradient id="emeraldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#57534E' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#57534E' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="loans"
                  name="Loans"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#emeraldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Lenders */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h2 className="font-display font-bold text-lg">Top Community Lenders</h2>
        </div>

        {topLenders.length === 0 ? (
          <p className="text-sm text-stone-500">No completed loans yet.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {topLenders.map((lender, idx) => (
              <div
                key={lender._id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5">
                  <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-800 font-display font-bold text-xs flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div>
                    <Link
                      to={`/profile/${lender._id}`}
                      className="font-display font-bold text-base text-[#161B18] hover:text-emerald-700"
                    >
                      {lender.name}
                    </Link>
                    <p className="text-xs text-stone-500">
                      {lender.community} · {lender.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 flex-wrap">
                  {lender.trust && <TrustBadge trust={lender.trust} />}
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#161B18]">
                      {lender.loansCount} loans
                    </p>
                    <p className="text-xs text-stone-500">
                      {formatINR(lender.valueShared)} shared
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
