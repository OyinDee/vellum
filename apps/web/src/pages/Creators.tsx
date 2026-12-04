import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Avatar } from '../components/Avatar';
import { PageHeader, Spinner, ArrowUpRight } from './_shared';

export default function Creators() {
  const { data, isLoading } = useQuery({ queryKey: ['creators', 'top'], queryFn: api.creators.top });

  return (
    <div className="page pt-10">
      <PageHeader eyebrow="The people" title={<>Who makes the work.</>}>
        <p className="max-w-xs text-sm leading-relaxed text-[var(--color-ink-soft)]">
          Independent makers who keep their own rights and ship on their own terms. Each one is
          rated by buyers who actually paid.
        </p>
      </PageHeader>

      {isLoading ? (
        <Spinner label="Loading creators" />
      ) : (
        <div className="mt-8 grid gap-px border border-[var(--color-line)] bg-[var(--color-line)] md:grid-cols-2">
          {data?.map((creator, i) => (
            <Link
              key={creator.id}
              to={`/creators/${creator.handle}`}
              className="group relative bg-[#fffdf7] p-6 transition hover:bg-[var(--color-paper-2)] md:p-8"
            >
              <span className="absolute right-5 top-5 font-mono text-[10px] text-[var(--color-ink-faint)]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-4">
                <Avatar name={creator.name} color={creator.avatarColor} size="lg" />
                <div className="min-w-0">
                  <h2 className="font-display text-2xl leading-tight">{creator.name}</h2>
                  <p className="font-mono text-[10px] text-[var(--color-ink-soft)]">@{creator.handle}</p>
                </div>
              </div>
              <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
                {creator.bio}
              </p>
              <div className="mt-6 flex items-center justify-between border-t border-[var(--color-line)] pt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--color-ink-soft)]">
                <span>{creator.works} works</span>
                <span>★ {creator.rating.toFixed(1)}</span>
                <span>{creator.sales} sold</span>
                <ArrowUpRight className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-12 border border-[var(--color-line)] bg-[var(--color-paper-2)] p-8">
        <p className="mono-label">Are you a maker?</p>
        <h2 className="mt-2 max-w-lg text-3xl leading-tight">
          Put your work next to theirs. Keep the copyright.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--color-ink-soft)]">
          Listing takes a minute. Delivery is instant, payment is held in escrow, and the fee is 5%
          only when money moves.
        </p>
        <Link to="/studio" className="btn btn-primary mt-5 text-xs">
          Open the studio
        </Link>
      </div>
    </div>
  );
}
