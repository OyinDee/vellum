import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { KIND_LABEL } from '@shared';
import { api } from '../lib/api';
import { ListingCard } from '../components/ListingCard';
import { Avatar } from '../components/Avatar';
import { ArrowRight } from './_shared';
import { money } from '../lib/format';

const MARQUEE = [
  'Instant delivery',
  '5% flat fee',
  'Creator owned',
  'Type · Code · Art · Audio',
  'New drops weekly',
  'Independent makers',
];

export default function Home() {
  const { data: featured } = useQuery({ queryKey: ['featured'], queryFn: api.listings.featured });
  const { data: creators } = useQuery({ queryKey: ['creators', 'top'], queryFn: api.creators.top });

  const shelf = featured?.slice(0, 3) ?? [];
  const collage = featured?.slice(0, 3) ?? [];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mesh pointer-events-none absolute inset-0 opacity-90" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-[var(--color-violet)] opacity-[0.16] blur-3xl float-slow"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-20 top-40 h-[360px] w-[360px] rounded-full bg-[var(--color-mint)] opacity-[0.16] blur-3xl float-slower"
          aria-hidden="true"
        />

        <div className="page relative grid items-center gap-14 pb-16 pt-14 lg:grid-cols-[1.04fr_0.96fr] lg:pb-24 lg:pt-20">
          <div className="reveal">
            <h1 className="text-balance text-[clamp(3rem,7vw,5.6rem)] font-semibold leading-[0.9] tracking-[-0.045em]">
              Buy the work.
              <br />
              Not the{' '}
              <span className="font-serif italic font-normal ink-gradient">promise.</span>
            </h1>

            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[var(--color-ink-soft)]">
              Typefaces, templates, code, art and audio from independent makers. Buy it, download
              it, keep it. Delivered the moment you pay, licensed for real work.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/market" className="btn btn-primary">
                Browse the market
                <ArrowRight />
              </Link>
              <Link to="/creators" className="btn btn-ghost">
                Meet the creators
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[var(--color-line)] pt-6">
              {[
                ['5%', 'flat platform fee'],
                ['Instant', 'download on payment'],
                ['7', 'categories of craft'],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="font-display text-[1.7rem] font-semibold leading-none tracking-[-0.03em]">
                    {value}
                  </p>
                  <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Collage */}
          <div className="relative reveal-2">
            <div className="grid grid-cols-2 items-start gap-4">
              {collage.slice(0, 2).map((l, i) => (
                <Link
                  key={l.id}
                  to={`/work/${l.slug}`}
                  className={`group block ${i === 1 ? 'mt-14' : ''}`}
                  aria-label={l.title}
                >
                  <div className="cover aspect-[3/4] shadow-[0_30px_60px_-40px_rgba(14,13,11,0.85)] ring-1 ring-black/5 transition-transform duration-500 group-hover:-translate-y-1.5">
                    <img src={l.coverUrl} alt="" width={600} height={800} />
                  </div>
                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium">{l.title}</span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--color-ink-soft)]">
                      {money(l.priceCents)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Weekly payout strip */}
            <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-line)] bg-white/70 px-4 py-3 backdrop-blur">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]">
                  paid to creators this week
                </p>
                <p className="mt-1 font-display text-xl font-semibold leading-none tracking-[-0.03em]">
                  {money(14100)}
                </p>
              </div>
              <div className="flex h-9 items-end gap-1.5">
                {[38, 62, 45, 78, 56, 92, 70].map((h, i) => (
                  <span
                    key={i}
                    className="w-2 rounded-sm bg-gradient-to-t from-[var(--color-blue)]/25 to-[var(--color-blue)]"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ticker */}
      <section className="marquee-wrap overflow-hidden border-y border-[var(--color-ink)] bg-[var(--color-ink)] py-3 text-[var(--color-paper)]">
        <div className="marquee marquee-slow gap-10 whitespace-nowrap">
          {[0, 1].map((pass) => (
            <div key={pass} className="flex gap-10" aria-hidden={pass === 1}>
              {[...MARQUEE, ...MARQUEE].map((word, i) => (
                <span
                  key={`${pass}-${i}`}
                  className="flex items-center gap-10 font-mono text-[11px] uppercase tracking-[0.22em]"
                >
                  {word}
                  <span className="text-[var(--color-pink)]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="page mt-14">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono-label mr-2">Browse</span>
          {Object.entries(KIND_LABEL).map(([kind, label]) => (
            <Link key={kind} to={`/market?kind=${kind}`} className="tag">
              {label}
            </Link>
          ))}
          <Link to="/market" className="tag tag-active ml-auto inline-flex items-center gap-1.5">
            All works <ArrowRight />
          </Link>
        </div>
      </section>

      {/* Shelf */}
      <section className="page mt-14">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="mono-label">01 — On the shelf</p>
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)]">Chosen this week</h2>
          </div>
          <Link
            to="/market"
            className="link-underline hidden font-mono text-[10px] uppercase tracking-[0.14em] sm:inline-flex sm:items-center sm:gap-2"
          >
            All works <ArrowRight />
          </Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shelf.length === 0
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="card p-2.5">
                  <div className="skeleton aspect-[4/3] w-full rounded-[10px]" />
                  <div className="skeleton mt-4 h-4 w-2/3 rounded" />
                </div>
              ))
            : shelf.map((listing, i) => <ListingCard key={listing.id} listing={listing} index={i} />)}
        </div>
      </section>

      {/* Creators */}
      <section className="page mt-20">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="mono-label">02 — The people</p>
            <h2 className="mt-3 text-[clamp(2rem,4vw,3.2rem)]">Who makes the work</h2>
          </div>
          <Link
            to="/creators"
            className="link-underline hidden font-mono text-[10px] uppercase tracking-[0.14em] sm:inline-flex sm:items-center sm:gap-2"
          >
            All creators <ArrowRight />
          </Link>
        </div>
        <div className="mt-8 grid gap-3">
          {creators?.map((c, i) => (
            <Link
              key={c.id}
              to={`/creators/${c.handle}`}
              className="group card card-hover grid grid-cols-[26px_1fr_auto] items-center gap-4 px-4 py-3.5 md:grid-cols-[32px_1.2fr_1.5fr_auto_auto] md:gap-6"
            >
              <span className="font-mono text-[10px] text-[var(--color-ink-faint)]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={c.name} color={c.avatarColor} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{c.name}</p>
                  <p className="font-mono text-[10px] text-[var(--color-ink-soft)]">@{c.handle}</p>
                </div>
              </div>
              <p className="hidden truncate text-xs text-[var(--color-ink-soft)] md:block">{c.bio}</p>
              <div className="hidden text-right md:block">
                <p className="font-mono text-[11px]">{c.works} works</p>
                <p className="text-[10px] text-[var(--color-ink-faint)]">
                  ★ {c.rating.toFixed(1)} · {c.sales} sold
                </p>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-paper-2)] text-[var(--color-ink-soft)] transition group-hover:bg-[var(--color-ink)] group-hover:text-[var(--color-paper)]">
                <ArrowRight />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="page mt-20">
        <div className="mesh relative overflow-hidden rounded-3xl border border-[var(--color-line)] bg-white/60 p-8 md:p-12">
          <div className="grid items-center gap-8 md:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="mono-label">03 — For makers</p>
              <h2 className="mt-3 max-w-xl text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">
                Sell your work without chasing invoices.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--color-ink-soft)]">
                List once, deliver instantly, get paid when the buyer is satisfied. One flat 5% when
                money moves — nothing to collect, nothing to chase.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/studio" className="btn btn-primary">
                  Start selling <ArrowRight />
                </Link>
                <Link to="/signup" className="btn btn-ghost">
                  Create an account
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="cover aspect-[3/4] shadow-[0_30px_60px_-40px_rgba(14,13,11,0.85)]">
                <img src="/covers/3.svg" alt="" width={600} height={800} loading="lazy" />
              </div>
              <div className="cover mt-8 aspect-[3/4] shadow-[0_30px_60px_-40px_rgba(14,13,11,0.85)]">
                <img src="/covers/7.svg" alt="" width={600} height={800} loading="lazy" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="h-20" />
    </div>
  );
}
