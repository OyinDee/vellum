import type { ReactNode } from 'react';
import { cx } from '../lib/format';

export function ArrowRight({ className = '' }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <path d="M2 8h11M9 3.5L13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function ArrowUpRight({ className = '' }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <path d="M4 12L12 4M5.5 4H12v6.5" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function CoverTile({ n, className = '' }: { n: number; className?: string }) {
  return (
    <div className={cx('cover border border-[var(--color-line)]', className)}>
      <img src={`/covers/${n}.svg`} alt="" width={600} height={800} loading="lazy" />
    </div>
  );
}

export function Stars({ rating, count }: { rating: number; count?: number }) {
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-soft)]">
      <span className="flex" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <svg key={i} width="11" height="11" viewBox="0 0 12 12" className="mr-0.5">
            <path
              d="M6 1l1.5 3.2 3.5.4-2.6 2.4.7 3.5L6 8.8 2.9 10.5l.7-3.5L1 4.6l3.5-.4L6 1Z"
              fill={i < rounded ? 'var(--color-ink)' : 'none'}
              stroke="var(--color-ink)"
              strokeWidth="0.8"
            />
          </svg>
        ))}
      </span>
      <span aria-label={`Rated ${rating} out of 5`}>{rating.toFixed(1)}</span>
      {typeof count === 'number' && <span className="text-[var(--color-ink-faint)]">({count})</span>}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 border-b border-[var(--color-line)] pb-8 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="mono-label">{eyebrow}</p>
        <h1 className="mt-3 text-[clamp(2.6rem,5vw,4.2rem)] leading-[0.95]">{title}</h1>
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </header>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-[var(--color-ink-soft)]">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-ink)]" />
      <span className="font-mono text-[10px] uppercase tracking-[0.16em]">{label}</span>
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div className="border border-[var(--color-red)] bg-[#fbeaea] px-4 py-3 text-sm text-[var(--color-red)]">
      {message}
    </div>
  );
}
