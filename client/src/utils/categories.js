import {
  Camera,
  BookOpen,
  Wrench,
  Dumbbell,
  UtensilsCrossed,
  PartyPopper,
  Shirt,
  Package,
} from 'lucide-react';

export const CATEGORIES = [
  'Electronics',
  'Books & Study',
  'Tools',
  'Sports',
  'Kitchen',
  'Event & Party',
  'Clothing',
  'Other',
];

export const CATEGORY_META = {
  Electronics: {
    icon: Camera,
    gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
    badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    description: 'Cameras, projectors, tablets & speakers',
  },
  'Books & Study': {
    icon: BookOpen,
    gradient: 'from-amber-500 via-orange-500 to-rose-600',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Textbooks, calculators & study kits',
  },
  Tools: {
    icon: Wrench,
    gradient: 'from-slate-700 via-zinc-700 to-stone-800',
    badgeBg: 'bg-slate-100 text-slate-800 border-slate-200',
    description: 'Drills, ladders, soldering & repair gear',
  },
  Sports: {
    icon: Dumbbell,
    gradient: 'from-lime-600 via-emerald-600 to-green-700',
    badgeBg: 'bg-lime-50 text-lime-800 border-lime-200',
    description: 'Rackets, camping tents & fitness gear',
  },
  Kitchen: {
    icon: UtensilsCrossed,
    gradient: 'from-orange-500 via-amber-600 to-yellow-600',
    badgeBg: 'bg-orange-50 text-orange-800 border-orange-200',
    description: 'Air fryers, mixers, grinders & bakeware',
  },
  'Event & Party': {
    icon: PartyPopper,
    gradient: 'from-fuchsia-600 via-purple-600 to-indigo-700',
    badgeBg: 'bg-purple-50 text-purple-800 border-purple-200',
    description: 'Speakers, fairy lights & board games',
  },
  Clothing: {
    icon: Shirt,
    gradient: 'from-sky-600 via-blue-600 to-indigo-700',
    badgeBg: 'bg-sky-50 text-sky-800 border-sky-200',
    description: 'Blazers, formal wear & event outfits',
  },
  Other: {
    icon: Package,
    gradient: 'from-stone-600 via-neutral-600 to-zinc-700',
    badgeBg: 'bg-stone-100 text-stone-800 border-stone-200',
    description: 'Luggage, travel gear & everyday extras',
  },
};

export function getCategoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}
