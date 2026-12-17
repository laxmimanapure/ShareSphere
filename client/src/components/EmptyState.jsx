export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-white border border-stone-200/80 rounded-2xl p-8 sm:p-12 text-center max-w-lg mx-auto shadow-xs">
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="font-display text-lg font-bold text-[#161B18] mb-1.5">{title}</h3>
      <p className="text-sm text-stone-600 mb-5 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}
