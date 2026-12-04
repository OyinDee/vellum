import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CoverTile } from './_shared';

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="page grid min-h-[78vh] items-center gap-12 py-10 lg:grid-cols-[0.95fr_1.05fr]">
      <div className="mx-auto w-full max-w-sm">
        <Link to="/" className="font-display text-2xl">
          Vellum
        </Link>
        <h1 className="mt-10 text-4xl leading-none">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-soft)]">{subtitle}</p>
        <div className="mt-8">{children}</div>
        <div className="mt-6 text-xs text-[var(--color-ink-soft)]">{footer}</div>
      </div>

      <div className="relative hidden h-full min-h-[560px] overflow-hidden border border-[var(--color-line)] bg-[var(--color-ink)] lg:block">
        <div className="grid h-full grid-cols-2 gap-3 p-8">
          <CoverTile n={3} className="mt-10 aspect-[3/4] border-0 opacity-90" />
          <CoverTile n={7} className="aspect-[3/4] border-0 opacity-90" />
          <CoverTile n={11} className="aspect-[3/4] border-0 opacity-90" />
          <CoverTile n={5} className="mt-10 aspect-[3/4] border-0 opacity-90" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(21,20,16,0.92)] via-[rgba(21,20,16,0.15)] to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8 text-[var(--color-paper)]">
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#8f8a7c]">
            Why buyers stay
          </p>
          <p className="mt-2 max-w-md font-display text-3xl leading-[1.05]">
            “The money is real, and it is still mine until I say otherwise.”
          </p>
          <p className="mt-3 text-xs text-[#b9b3a3]">— how a buyer described their first order</p>
        </div>
      </div>
    </div>
  );
}
