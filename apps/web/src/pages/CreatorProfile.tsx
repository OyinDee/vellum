import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Avatar } from '../components/Avatar';
import { ListingCard } from '../components/ListingCard';
import { EmptyState } from '../components/EmptyState';
import { Spinner } from './_shared';
import { compactNumber } from '../lib/format';

export default function CreatorProfile() {
  const { handle = '' } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['creator', handle],
    queryFn: () => api.creators.profile(handle),
  });

  if (isLoading) return <Spinner label="Opening the studio" />;
  if (!data) {
    return (
      <div className="page py-24 text-center">
        <h1 className="text-4xl">No creator by that handle.</h1>
        <Link to="/creators" className="btn btn-outline mt-5 inline-flex">
          All creators
        </Link>
      </div>
    );
  }

  return (
    <div className="page pt-10">
      <nav className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]" aria-label="Breadcrumb">
        <Link to="/creators" className="hover:text-[var(--color-ink)]">Creators</Link>
        <span>/</span>
        <span className="text-[var(--color-ink-soft)]">@{data.handle}</span>
      </nav>

      <header className="mt-6 flex flex-col gap-6 border-b border-[var(--color-line)] pb-8 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-5">
          <Avatar name={data.name} color={data.avatarColor} size="xl" />
          <div>
            <h1 className="text-[clamp(2.4rem,4.5vw,3.6rem)] leading-none">{data.name}</h1>
            <p className="mt-1 font-mono text-[11px] text-[var(--color-ink-soft)]">@{data.handle}</p>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--color-ink-soft)]">{data.bio}</p>
          </div>
        </div>
        <dl className="flex gap-8 border-t border-[var(--color-line)] pt-4 md:border-0 md:pt-0">
          {[
            ['Works', String(data.stats.works)],
            ['Sold', compactNumber(data.stats.sales)],
            ['Rating', data.stats.rating.toFixed(1)],
            ['Reviews', compactNumber(data.stats.reviews)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--color-ink-faint)]">{label}</dt>
              <dd className="mt-1 font-display text-2xl leading-none">{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="text-3xl">The work</h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]">
            {data.listings.length} {data.listings.length === 1 ? 'piece' : 'pieces'}
          </span>
        </div>
        {data.listings.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="Nothing published yet" body="This creator has not put work on the shelf." />
          </div>
        ) : (
          <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {data.listings.map((listing, i) => (
              <ListingCard key={listing.id} listing={listing} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
