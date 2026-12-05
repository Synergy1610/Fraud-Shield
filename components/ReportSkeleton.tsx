export function ReportSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto mt-10 max-w-4xl px-5 sm:px-8"
    >
      <div className="overflow-hidden rounded-lg border border-rule bg-surface">
        <div className="flex items-center gap-2.5 border-b border-rule p-5">
          <span className="size-2 rounded-full bg-accent motion-safe:animate-pulse" />
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Checking the message…
          </p>
        </div>

        <div className="space-y-3 p-5">
          <div className="h-5 w-2/3 rounded bg-surface-2 motion-safe:animate-pulse" />
          <div className="h-4 w-full rounded bg-surface-2 motion-safe:animate-pulse" />
          <div className="h-4 w-5/6 rounded bg-surface-2 motion-safe:animate-pulse" />
        </div>

        <div className="grid border-t border-rule md:grid-cols-2">
          <div className="space-y-3 border-b border-rule p-5 md:border-b-0 md:border-r">
            <div className="h-3 w-24 rounded bg-surface-2 motion-safe:animate-pulse" />
            <div className="h-4 w-full rounded bg-surface-2 motion-safe:animate-pulse" />
            <div className="h-4 w-4/5 rounded bg-surface-2 motion-safe:animate-pulse" />
          </div>
          <div className="space-y-3 p-5">
            <div className="h-3 w-24 rounded bg-surface-2 motion-safe:animate-pulse" />
            <div className="h-4 w-full rounded bg-surface-2 motion-safe:animate-pulse" />
            <div className="h-4 w-3/4 rounded bg-surface-2 motion-safe:animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
