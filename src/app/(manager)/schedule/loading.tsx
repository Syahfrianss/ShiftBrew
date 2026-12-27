export default function ScheduleLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="h-7 w-36 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="h-16 w-56 animate-pulse rounded-lg bg-muted" />
        <div className="h-16 w-72 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="space-y-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-5 w-40 animate-pulse rounded bg-muted" />
            <div className="space-y-2">
              <div className="h-20 animate-pulse rounded-lg border border-border bg-card" />
              <div className="h-20 animate-pulse rounded-lg border border-border bg-card" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
