import { Check } from 'lucide-react';

interface BrandToastProps {
  message: string | null;
}

export function BrandToast({ message }: BrandToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] start-4 sm:start-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-walnut dark:bg-ivory text-ivory dark:text-charcoal text-sm font-medium shadow-lg border border-brass/50 dark:border-sand-border transition-transform duration-200 max-w-[calc(100vw-2rem)]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded bg-olive text-white shrink-0">
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
      </span>
      <span className="break-words">{message}</span>
    </div>
  );
}
