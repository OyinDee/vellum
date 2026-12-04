import type { ReactNode } from 'react';

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-[var(--color-line)] px-6 py-16 text-center">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-ink-faint)]">
        Nothing here yet
      </span>
      <h3 className="mt-3 font-display text-2xl">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--color-ink-soft)]">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
