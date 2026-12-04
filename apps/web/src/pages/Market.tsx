import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { KIND_LABEL } from '@shared';
import { api } from '../lib/api';
import { ListingCard } from '../components/ListingCard';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from './_shared';
import { cx } from '../lib/format';

const SORTS = [
  ['trending', 'Trending'],
  ['newest', 'Newest'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Best rated'],
] as const;

export default function Market() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const kind = params.get('kind') ?? 'all';
  const sort = params.get('sort') ?? 'trending';
  const page = Number(params.get('page') ?? 1);
  const [search, setSearch] = useState(q);

  useEffect(() => setSearch(q), [q]);

  const { data, isLoading } = useQuery({
    queryKey: ['listings', { q, kind, sort, page }],
    queryFn: () => api.listings.list({ q, kind, sort, page, pageSize: 12 }),
  });

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="page pt-10 md:pt-14">
      <PageHeader
        eyebrow="The market"
        title={
          <>
            All the <em className="italic text-[var(--color-blue)]">work</em>, in one place.
          </>
        }
      >
        <p className="max-w-xs text-sm leading-relaxed text-[var(--color-ink-soft)]">
          Sixteen works from independent makers. Filter by craft, price and rating — or search for
          something specific.
        </p>
      </PageHeader>

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setParam('q', search.trim());
            }}
          >
            <label htmlFor="market-search" className="mono-label">
              Search
            </label>
            <input
              id="market-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Typeface, template…"
              className="field mt-2 text-sm"
            />
          </form>

          <div className="mt-7">
            <p className="mono-label">Craft</p>
            <div className="mt-2 flex flex-wrap gap-1.5 lg:flex-col lg:items-start">
              <button
                type="button"
                onClick={() => setParam('kind', 'all')}
                className={cx(
                  'tag text-left',
                  kind === 'all'
                    ? 'tag-active'
                    : '',
                )}
              >
                Everything
              </button>
              {Object.entries(KIND_LABEL).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setParam('kind', value)}
                  className={cx(
                    'tag text-left',
                    kind === value
                      ? 'tag-active'
                      : '',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7">
            <label htmlFor="market-sort" className="mono-label">
              Sort by
            </label>
            <select
              id="market-sort"
              value={sort}
              onChange={(e) => setParam('sort', e.target.value)}
              className="field mt-2 text-sm"
            >
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </aside>

        <div>
          <div className="flex items-baseline justify-between border-b border-[var(--color-line)] pb-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-soft)]">
              {isLoading ? 'Searching…' : `${data?.total ?? 0} works`}
              {q && <span className="text-[var(--color-ink-faint)]"> for “{q}”</span>}
            </p>
            {kind !== 'all' && (
              <button
                type="button"
                onClick={() => setParam('kind', 'all')}
                className="font-mono text-[10px] uppercase tracking-[0.14em] underline-offset-2 hover:underline"
              >
                Clear craft ×
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>
                  <div className="skeleton aspect-[4/3] w-full" />
                  <div className="skeleton mt-3 h-5 w-2/3" />
                  <div className="skeleton mt-2 h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((listing, i) => (
                  <ListingCard key={listing.id} listing={listing} index={i} />
                ))}
              </div>

              {totalPages > 1 && (
                <nav className="mt-12 flex items-center justify-between border-t border-[var(--color-line)] pt-5" aria-label="Pagination">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setParam('page', String(page - 1))}
                    className="btn btn-ghost h-9 min-h-9 text-xs disabled:opacity-30"
                  >
                    ← Previous
                  </button>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-soft)]">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setParam('page', String(page + 1))}
                    className="btn btn-ghost h-9 min-h-9 text-xs disabled:opacity-30"
                  >
                    Next →
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="Nothing matches that yet"
                body="Try a broader search, or clear the craft filter to see the whole shelf."
                action={
                  <button
                    type="button"
                    onClick={() => setParams({}, { replace: true })}
                    className="btn btn-outline text-xs"
                  >
                    Reset filters
                  </button>
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
