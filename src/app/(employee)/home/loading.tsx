export default function HomeLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="h-7 w-24 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
      </div>
      <section className="space-y-3">
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        <div className="h-24 animate-pulse rounded-lg border border-dashed border-border bg-card" />
      </section>
      <section className="space-y-3">
        <div className="h-5 w-40 animate-pulse rounded bg-muted" />
        <div className="space-y-2">
          <div className="h-5 w-32 animate-pulse rounded bg-muted" />
          <div className="h-20 animate-pulse rounded-lg border border-border bg-card" />
          <div className="h-20 animate-pulse rounded-lg border border-border bg-card" />
        </div>
      </section>
    </div>
  );
}
