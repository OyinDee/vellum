import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { KIND_LABEL } from '@shared';
import { api } from '../lib/api';
import { money, dateLong, compactNumber } from '../lib/format';
import { Avatar } from '../components/Avatar';
import { ListingCard } from '../components/ListingCard';
import { CheckoutModal } from '../components/CheckoutModal';
import { Stars, Spinner, ArrowUpRight } from './_shared';
import { useAuth } from '../context/AuthContext';

function Description({ text }: { text: string }) {
  const blocks = useMemo(() => text.split(/\n{2,}/), [text]);
  return (
    <div className="space-y-4 text-[15px] leading-[1.75] text-[var(--color-ink-soft)]">
      {blocks.map((block, i) => {
        // A block can mix prose and bullets: keep both, in order.
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const grouped: { prose: string[]; bullets: string[] }[] = [];
        for (const line of lines) {
          const isBullet = /^[-*]\s+/.test(line);
          const last = grouped[grouped.length - 1];
          if (isBullet) {
            const text = line.replace(/^[-*]\s+/, '');
            if (last && last.bullets.length && !last.prose.length) last.bullets.push(text);
            else grouped.push({ prose: [], bullets: [text] });
          } else if (last && last.prose.length && !last.bullets.length) {
            last.prose.push(line);
          } else {
            grouped.push({ prose: [line], bullets: [] });
          }
        }
        return (
          <div key={i} className="space-y-3">
            {grouped.map((g, j) =>
              g.bullets.length ? (
                <ul key={j} className="space-y-1.5 border-l-2 border-[var(--color-line)] pl-4">
                  {g.bullets.map((b) => (
                    <li key={b} className="text-sm">
                      {b}
                    </li>
                  ))}
                </ul>
              ) : (
                <p key={j} className={i === 0 && j === 0 ? 'text-[var(--color-ink)]' : ''}>
                  {g.prose.join(' ')}
                </p>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function ListingPage() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const { data: listing, isLoading, error } = useQuery({
    queryKey: ['listing', slug],
    queryFn: () => api.listings.detail(slug),
  });

  const { data: related } = useQuery({
    queryKey: ['listings', 'related', listing?.kind],
    queryFn: () => api.listings.list({ kind: listing!.kind, pageSize: 4 }),
    enabled: Boolean(listing?.kind),
  });

  if (isLoading) return <Spinner label="Opening the work" />;
  if (error || !listing) {
    return (
      <div className="page py-24 text-center">
        <p className="mono-label">404 — work not found</p>
        <h1 className="mt-3 text-5xl">This piece is not on the shelf.</h1>
        <Link to="/market" className="btn btn-outline mt-6 inline-flex">
          Back to the market
        </Link>
      </div>
    );
  }

  const isOwn = user?.id === listing.seller.id;
  const others = related?.items.filter((l) => l.id !== listing.id).slice(0, 3) ?? [];

  return (
    <div className="page pt-8">
      <nav className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]" aria-label="Breadcrumb">
        <Link to="/market" className="hover:text-[var(--color-ink)]">
          Market
        </Link>
        <span>/</span>
        <Link to={`/market?kind=${listing.kind}`} className="hover:text-[var(--color-ink)]">
          {KIND_LABEL[listing.kind]}
        </Link>
        <span>/</span>
        <span className="truncate text-[var(--color-ink-soft)]">{listing.title}</span>
      </nav>

      <div className="mt-6 grid gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="cover aspect-[4/3] border border-[var(--color-line)]">
            <img src={listing.coverUrl} alt={`Cover artwork for ${listing.title}`} width={1200} height={900} />
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[var(--color-line)] pb-4">
            <span className="badge border-[var(--color-ink)] text-[var(--color-ink)]">
              {KIND_LABEL[listing.kind]}
            </span>
            <span className="mono-label">{listing.license} license</span>
            <span className="mono-label">{compactNumber(listing.salesCount)} sold</span>
            <span className="ml-auto">
              <Stars rating={listing.ratingAvg} count={listing.ratingCount} />
            </span>
          </div>

          <h1 className="mt-6 text-[clamp(2.4rem,4.6vw,3.6rem)] leading-[0.98]">{listing.title}</h1>
          <p className="mt-3 max-w-xl font-display text-xl italic text-[var(--color-ink-soft)]">
            {listing.summary}
          </p>

          <div className="mt-8">
            <p className="mono-label">About this work</p>
            <div className="mt-4 max-w-2xl">
              <Description text={listing.description} />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {listing.tags.map((tag) => (
              <Link
                key={tag}
                to={`/market?q=${encodeURIComponent(tag)}`}
                className="border border-[var(--color-line)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--color-ink-soft)] transition hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
              >
                {tag}
              </Link>
            ))}
          </div>

          {/* Reviews */}
          <section className="mt-12 border-t border-[var(--color-line)] pt-8">
            <div className="flex items-end justify-between">
              <div>
                <p className="mono-label">From buyers</p>
                <h2 className="mt-2 text-3xl">Reviews</h2>
              </div>
              <Stars rating={listing.ratingAvg} count={listing.ratingCount} />
            </div>

            {listing.reviews.length === 0 ? (
              <p className="mt-5 text-sm text-[var(--color-ink-soft)]">
                No written reviews yet. {compactNumber(listing.ratingCount)} buyers have rated this
                work.
              </p>
            ) : (
              <ul className="mt-6 space-y-6">
                {listing.reviews.map((review) => (
                  <li key={review.id} className="border-b border-[var(--color-line)] pb-6 last:border-0">
                    <div className="flex items-center gap-3">
                      <Avatar name={review.author.name} color={review.author.avatarColor} size="sm" />
                      <div>
                        <p className="text-sm font-medium">{review.author.name}</p>
                        <p className="font-mono text-[10px] text-[var(--color-ink-faint)]">
                          @{review.author.handle} · {dateLong(review.createdAt)}
                        </p>
                      </div>
                      <span className="ml-auto">
                        <Stars rating={review.rating} />
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-soft)]">
                      {review.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Purchase column */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <div className="flex items-baseline justify-between">
              <p className="font-display text-4xl leading-none">{money(listing.priceCents)}</p>
              <span className="mono-label">{listing.license}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
              One-time purchase · instant access once delivered
            </p>

            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              disabled={isOwn}
              className="btn btn-primary mt-5 w-full"
            >
              {isOwn ? 'This is your listing' : 'Buy now'}
            </button>
            <p className="mt-2 text-center text-[10px] text-[var(--color-ink-faint)]">
              Instant download. Three days to check it is what you expected.
            </p>

            <dl className="mt-6 space-y-3 border-t border-[var(--color-line)] pt-5 text-xs">
              <div className="flex gap-3">
                <span className="mt-0.5 text-[var(--color-ink-faint)]" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path d="M3 6.5V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2.5M3 6.5h10v6a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 12.5v-6Z" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </span>
                <div>
                  <dt className="font-medium">Instant delivery</dt>
                  <dd className="mt-0.5 leading-relaxed text-[var(--color-ink-soft)]">
                    {listing.fileLabel} unlocks the moment the creator marks it delivered.
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="mt-0.5 text-[var(--color-ink-faint)]" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path d="M8 1.5l5.5 2v4c0 3.2-2.3 5.7-5.5 7-3.2-1.3-5.5-3.8-5.5-7v-4l5.5-2Z" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M5.5 8l1.8 1.8L11 6.2" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </span>
                <div>
                  <dt className="font-medium">Payment protection</dt>
                  <dd className="mt-0.5 leading-relaxed text-[var(--color-ink-soft)]">
                    Funds held for 3 days after delivery. Dispute before release if it is not as described.
                  </dd>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="mt-0.5 text-[var(--color-ink-faint)]" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path d="M2.5 8.5L6 12l7.5-8" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </span>
                <div>
                  <dt className="font-medium">License included</dt>
                  <dd className="mt-0.5 leading-relaxed text-[var(--color-ink-soft)]">
                    {listing.license.toLowerCase()} rights with a certificate of purchase.
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="card mt-4 p-5">
            <p className="mono-label">The creator</p>
            <Link to={`/creators/${listing.seller.handle}`} className="group mt-3 flex items-center gap-3">
              <Avatar name={listing.seller.name} color={listing.seller.avatarColor} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{listing.seller.name}</p>
                <p className="font-mono text-[10px] text-[var(--color-ink-soft)]">
                  @{listing.seller.handle}
                </p>
              </div>
              <span className="ml-auto text-[var(--color-ink-faint)] transition group-hover:text-[var(--color-ink)]">
                <ArrowUpRight />
              </span>
            </Link>
            {listing.seller.bio && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--color-ink-soft)]">
                {listing.seller.bio}
              </p>
            )}
            <div className="mt-4 flex gap-4 border-t border-[var(--color-line)] pt-3 font-mono text-[10px] text-[var(--color-ink-soft)]">
              <span>{listing.seller._count.listings} works</span>
              <span>★ {listing.ratingAvg.toFixed(1)}</span>
              <span>joined {dateLong(listing.seller.createdAt)}</span>
            </div>
          </div>
        </aside>
      </div>

      {others.length > 0 && (
        <section className="mt-20 border-t border-[var(--color-line)] pt-10">
          <div className="flex items-end justify-between">
            <h2 className="text-3xl">More in {KIND_LABEL[listing.kind]}</h2>
            <Link to={`/market?kind=${listing.kind}`} className="link-underline font-mono text-[10px] uppercase tracking-[0.14em]">
              See all
            </Link>
          </div>
          <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((l, i) => (
              <ListingCard key={l.id} listing={l} index={i} />
            ))}
          </div>
        </section>
      )}

      <CheckoutModal listing={listing} open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </div>
  );
}
