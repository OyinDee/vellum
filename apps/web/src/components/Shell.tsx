import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../lib/useRealtime';
import { AccountMenu } from './AccountMenu';
import { NotificationsMenu } from './NotificationsMenu';

function Wordmark() {
  return (
    <Link to="/" className="group flex items-center gap-2" aria-label="Vellum home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-ink)] text-[var(--color-paper)] transition-transform duration-300 group-hover:-rotate-6">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2 2l6 12 6-12" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="font-display text-[1.5rem] font-semibold leading-none tracking-[-0.04em]">
        Vellum
      </span>
    </Link>
  );
}

const NAV = [
  { to: '/market', label: 'Market' },
  { to: '/creators', label: 'Creators' },
  { to: '/escrow', label: 'Escrow' },
];

export function Shell() {
  const { user, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  useRealtime(Boolean(user));

  const { data: wallet } = useQuery({
    queryKey: ['wallet'],
    queryFn: api.wallet.get,
    enabled: Boolean(user),
  });

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/market?q=${encodeURIComponent(query.trim())}` : '/market');
    setMobileOpen(false);
  };

  const nav = user ? [...NAV, { to: '/analytics', label: 'Analytics' }] : NAV;

  return (
    <div className="flex min-h-screen flex-col">
      <div className="border-b border-[var(--color-line)] bg-[var(--color-ink)] text-[var(--color-paper)]">
        <div className="page flex h-7 items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em]">
          <p className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-pink)]" />
            Digital craft, delivered instantly
          </p>
          <div className="hidden gap-5 sm:flex">
            <span>Instant delivery</span>
            <span>5% platform fee</span>
            <Link to="/signup" className="underline-offset-2 hover:underline">
              Open an account
            </Link>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-[var(--color-line)] glass">
        <div className="page flex h-16 items-center gap-6">
          <Wordmark />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--color-ink)] text-[var(--color-paper)]'
                      : 'text-[var(--color-ink-soft)] hover:bg-white hover:text-[var(--color-ink)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <form onSubmit={submitSearch} className="ml-auto hidden w-full max-w-xs lg:block" role="search">
            <label htmlFor="site-search" className="sr-only">
              Search the market
            </label>
            <div className="relative">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-faint)]"
                width="13"
                height="13"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3" />
                <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              <input
                id="site-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search type, templates, code…"
                className="field h-9 min-h-9 border-[var(--color-line)] bg-transparent pl-8 text-xs"
              />
            </div>
          </form>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            {!loading && user && (
              <>
                <Link
                  to="/wallet"
                  className="hidden items-center gap-2 border border-[var(--color-line)] px-2.5 py-2 font-mono text-[11px] transition hover:border-[var(--color-ink)] sm:flex"
                  title="Wallet balance"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-green)]" />
                  {money(wallet?.balanceCents ?? user.balanceCents)}
                </Link>
                <NotificationsMenu />
                <AccountMenu user={user} />
              </>
            )}

            {!loading && !user && (
              <div className="hidden items-center gap-2 sm:flex">
                <Link to="/signin" className="btn btn-ghost h-9 min-h-9 px-3 text-xs">
                  Sign in
                </Link>
                <Link to="/signup" className="btn btn-primary h-9 min-h-9 px-3 text-xs">
                  Join Vellum
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center border border-[var(--color-line)] md:hidden"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                {mobileOpen ? (
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.4" />
                ) : (
                  <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.4" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[var(--color-line)] bg-[var(--color-paper)] px-5 py-4 md:hidden">
            <form onSubmit={submitSearch} className="mb-3" role="search">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the market"
                aria-label="Search the market"
                className="field text-sm"
              />
            </form>
            <nav className="flex flex-col" aria-label="Mobile">
              {nav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="border-b border-[var(--color-line)] py-2.5 text-sm"
                >
                  {item.label}
                </Link>
              ))}
              {user ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="border-b border-[var(--color-line)] py-2.5 text-sm">
                    Dashboard
                  </Link>
                  <Link to="/studio" onClick={() => setMobileOpen(false)} className="border-b border-[var(--color-line)] py-2.5 text-sm">
                    Studio
                  </Link>
                  <Link to="/wallet" onClick={() => setMobileOpen(false)} className="border-b border-[var(--color-line)] py-2.5 text-sm">
                    Wallet · {money(wallet?.balanceCents ?? user.balanceCents)}
                  </Link>
                </>
              ) : (
                <div className="mt-3 flex gap-2">
                  <Link to="/signin" onClick={() => setMobileOpen(false)} className="btn btn-outline flex-1 text-xs">
                    Sign in
                  </Link>
                  <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn btn-primary flex-1 text-xs">
                    Join Vellum
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-24 border-t border-[var(--color-line)] bg-[var(--color-ink)] text-[var(--color-paper)]">
        <div className="page py-14">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <p className="font-display text-4xl leading-none">Vellum</p>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#b9b3a3]">
                A marketplace for digital craft. Typefaces, templates, code, art and audio from
                people who make things — priced fairly, delivered the moment you pay.
              </p>
              <p className="mt-6 inline-flex items-center gap-2 border border-[#3a382f] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[#b9b3a3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-pink)]" />
                Sandbox demo — no real money
              </p>
            </div>
            <FooterCol
              title="Marketplace"
              links={[
                ['Browse everything', '/market'],
                ['Creators', '/creators'],
                ['Sell your work', '/studio'],
                ['How escrow works', '/escrow'],
              ]}
            />
            <FooterCol
              title="Account"
              links={[
                ['Dashboard', '/dashboard'],
                ['Wallet & ledger', '/wallet'],
                ['Sign in', '/signin'],
                ['Create account', '/signup'],
              ]}
            />
            <FooterCol
              title="The fine print"
              links={[
                ['5% platform fee', '/escrow'],
                ['Dispute policy', '/escrow'],
                ['License types', '/escrow'],
              ]}
            />
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-[#3a382f] pt-6 font-mono text-[9px] uppercase tracking-[0.16em] text-[#8f8a7c] sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Vellum — a portfolio build</span>
            <span>React · NestJS · Prisma · Node WebSockets</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="mono-label text-[#8f8a7c]">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map(([label, to]) => (
          <li key={label}>
            <Link to={to} className="text-sm text-[#cfc9ba] transition hover:text-white">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
