export function LoadingSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading company records">
      <div className="flex items-center justify-between pb-1">
        <div className="h-9 w-40 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
      </div>
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
          aria-hidden="true"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-2/3 space-y-2">
              <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="h-6 w-20 animate-pulse rounded-full bg-slate-200" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3.5 sm:grid-cols-4">
            <div className="h-8 animate-pulse rounded bg-slate-100" />
            <div className="h-8 animate-pulse rounded bg-slate-100" />
            <div className="h-8 animate-pulse rounded bg-slate-100" />
            <div className="h-8 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading 600 company records...</span>
    </div>
  );
}
