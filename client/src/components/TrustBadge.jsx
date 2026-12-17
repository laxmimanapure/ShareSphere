import { Award, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';

export function TrustBadge({ trust, compact = false }) {
  if (!trust) return null;
  const { score, badge } = trust;

  const styleMap = {
    Star: {
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: Sparkles,
    },
    Trusted: {
      cls: 'bg-teal-50 text-teal-800 border-teal-200',
      icon: ShieldCheck,
    },
    'Building trust': {
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Award,
    },
    'New member': {
      cls: 'bg-stone-100 text-stone-700 border-stone-200',
      icon: UserCheck,
    },
  };

  const { cls, icon: Icon } = styleMap[badge] || styleMap['New member'];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{score}</span>
      {!compact && <span className="opacity-80">· {badge}</span>}
    </span>
  );
}

export function TrustRing({ score = 0, size = 76 }) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  const strokeColor =
    score >= 90 ? '#059669' : score >= 75 ? '#0D9488' : '#D97706';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E7E5E4"
          strokeWidth="6"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-display font-bold text-lg text-[#161B18]">{score}</span>
    </div>
  );
}
