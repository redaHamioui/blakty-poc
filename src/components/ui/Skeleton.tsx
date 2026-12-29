interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-sand-border/70 dark:bg-walnut-border/70 ${className}`}
    />
  );
}

export function SkeletonCard({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite" aria-label="Chargement des éléments" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="p-4 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface space-y-3"
        >
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
          <div className="pt-2 flex items-center justify-between gap-2">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div role="status" aria-live="polite" aria-label="Chargement du tableau" className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden">
      <div className="p-3 border-b border-sand-border dark:border-walnut-border flex gap-3">
        {Array.from({ length: cols }).map((_, idx) => (
          <Skeleton key={idx} className="h-4 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-sand-border dark:divide-walnut-border">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="p-3 flex gap-3">
            {Array.from({ length: cols }).map((_, cIdx) => (
              <Skeleton key={cIdx} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonStepper({ steps = 4 }: { steps?: number }) {
  return (
    <div role="status" aria-live="polite" aria-label="Chargement du parcours" className="space-y-4">
      <div className="flex items-center gap-2">
        {Array.from({ length: steps }).map((_, idx) => (
          <Skeleton key={idx} className="h-9 flex-1" />
        ))}
      </div>
      <div className="p-5 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface space-y-3">
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-2/3" />
      </div>
    </div>
  );
}
