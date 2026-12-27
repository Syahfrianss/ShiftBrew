export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="h-7 w-36 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
      <div className="h-9 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="space-y-5">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="space-y-3 rounded-lg border border-border bg-card p-4"
          >
            <div className="h-5 w-40 animate-pulse rounded bg-muted" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {[0, 1, 2, 3, 4].map((j) => (
                <div
                  key={j}
                  className="h-16 animate-pulse rounded-md bg-muted/60"
                />
              ))}
            </div>
            <div className="space-y-2">
              <div className="h-14 animate-pulse rounded-md bg-muted/40" />
              <div className="h-14 animate-pulse rounded-md bg-muted/40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
