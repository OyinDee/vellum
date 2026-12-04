import { Link } from 'react-router-dom';
import type { Listing } from '@shared';
import { KIND_LABEL } from '@shared';
import { money, compactNumber } from '../lib/format';

export function ListingCard({ listing, index }: { listing: Listing; index?: number }) {
  return (
    <Link
      to={`/work/${listing.slug}`}
      className="group card card-hover block overflow-hidden p-2.5 focus-visible:outline-none"
      style={{ animationDelay: `${(index ?? 0) * 70}ms` }}
    >
      <div className="cover relative aspect-[4/3]">
        <img
          src={listing.coverUrl}
          alt=""
          width={800}
          height={600}
          loading="lazy"
          className="h-full w-full"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0 opacity-70" />

        {listing.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-[var(--color-butter)] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--color-ink)] shadow-sm">
            Featured
          </span>
        )}

        <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--color-ink)] backdrop-blur">
          {KIND_LABEL[listing.kind]}
        </span>

        <span className="absolute bottom-3 right-3 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-white text-[var(--color-ink)] opacity-0 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 12L12 4M5.5 4H12v6.5" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </span>
      </div>

      <div className="flex items-start justify-between gap-3 px-1.5 pb-1 pt-3.5">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[1.02rem] font-semibold leading-tight tracking-[-0.02em]">
            {listing.title}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 truncate text-xs text-[var(--color-ink-soft)]">
            <span className="truncate">@{listing.seller.handle}</span>
            <span className="text-[var(--color-line)]" aria-hidden="true">
              /
            </span>
            <span aria-label={`${listing.ratingAvg} out of 5`} className="shrink-0">
              ★ {listing.ratingAvg.toFixed(1)}
            </span>
            <span className="text-[var(--color-line)]" aria-hidden="true">
              /
            </span>
            <span className="shrink-0">{compactNumber(listing.salesCount)} sold</span>
          </p>
        </div>
        <div className="shrink-0 text-right">
          <span className="inline-flex rounded-full bg-[var(--color-paper-2)] px-2.5 py-1 font-mono text-[11px] font-medium">
            {money(listing.priceCents)}
          </span>
        </div>
      </div>
    </Link>
  );
}
