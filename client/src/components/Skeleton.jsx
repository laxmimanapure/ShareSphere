export function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs animate-pulse">
      <div className="h-44 bg-stone-200/70" />
      <div className="p-4 space-y-3">
        <div className="h-4 w-24 bg-stone-200 rounded-full" />
        <div className="h-5 w-3/4 bg-stone-200 rounded-lg" />
        <div className="h-4 w-full bg-stone-100 rounded-lg" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-4 w-20 bg-stone-200 rounded" />
          <div className="h-5 w-16 bg-stone-200 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-stone-200/80 p-5 animate-pulse space-y-3"
        >
          <div className="flex justify-between">
            <div className="h-5 w-48 bg-stone-200 rounded" />
            <div className="h-5 w-20 bg-stone-200 rounded-full" />
          </div>
          <div className="h-4 w-2/3 bg-stone-100 rounded" />
        </div>
      ))}
    </div>
  );
}
