import { type ReactNode } from 'react';

interface SecondaryHeaderProps {
  eyebrow?: ReactNode;
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  actions?: ReactNode;
}

/**
 * Shared sticky header for secondary portals (/graveur, /trouver-un-graveur, /admin/settings).
 * Aligned with the homepage container scale (max-w-7xl mx-auto px-4 sm:px-6).
 */
export function SecondaryHeader({
  eyebrow,
  title,
  subtitle,
  leading,
  actions,
}: SecondaryHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-sand-border dark:border-walnut-border bg-ivory/95 dark:bg-walnut/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {leading && <div className="shrink-0">{leading}</div>}
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[11px] font-mono text-brass-text dark:text-brass-pale truncate">
                {eyebrow}
              </p>
            )}
            <h1 className="text-sm sm:text-base font-extrabold truncate">{title}</h1>
            {subtitle && (
              <p className="hidden sm:block text-[11px] text-stone dark:text-sand-soft truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
