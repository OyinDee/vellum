import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { money, dateShort } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/Avatar';
import { EmptyState } from '../components/EmptyState';
import { PageHeader, Spinner } from './_shared';
import { cx } from '../lib/format';

type Tab = 'purchase' | 'sale';

export default function Dashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('purchase');

  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: api.auth.stats });
  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders', tab],
    queryFn: () => api.orders.list(tab === 'sale' ? 'seller' : 'buyer'),
  });

  if (!user) return null;

  const counts = {
    purchase: stats?.purchases ?? 0,
    sale: stats?.sales ?? 0,
  };

  return (
    <div className="page pt-10">
      <PageHeader eyebrow="Your account" title={<>Good to see you, {user.name.split(' ')[0]}.</>}>
        <Link to="/wallet" className="btn btn-outline text-xs">
          Wallet · {money(stats?.walletCents ?? user.balanceCents)}
        </Link>
      </PageHeader>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          ['In escrow', money(stats?.inEscrowCents ?? 0), 'held for orders in progress', 'var(--color-blue)'],
          ['Earned', money(stats?.earnedCents ?? 0), 'released to you, lifetime', 'var(--color-green)'],
          ['Purchases', String(stats?.purchases ?? 0), 'orders you have placed', 'var(--color-violet)'],
          ['Sales', String(stats?.sales ?? 0), 'delivered and released', 'var(--color-pink)'],
        ].map(([label, value, note, tone]) => (
          <div key={label} className="card card-hover relative overflow-hidden p-4">
            <div
              className="absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-[0.16] blur-2xl"
              style={{ background: tone }}
              aria-hidden="true"
            />
            <p className="mono-label">{label}</p>
            <p className="mt-2.5 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.03em]">
              {value}
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--color-ink-soft)]">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-baseline justify-between border-b border-[var(--color-line)]">
        <div className="flex gap-6" role="tablist" aria-label="Orders">
          {(
            [
              ['purchase', 'Purchases', counts.purchase],
              ['sale', 'Sales', counts.sale],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cx(
                '-mb-px flex items-center gap-2 border-b-2 pb-3 text-sm transition',
                tab === value
                  ? 'border-[var(--color-ink)] text-[var(--color-ink)]'
                  : 'border-transparent text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]',
              )}
            >
              {label}
              <span className="font-mono text-[10px] text-[var(--color-ink-faint)]">{count}</span>
            </button>
          ))}
        </div>
        <Link to="/studio" className="pb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]">
          My studio →
        </Link>
      </div>

      {isLoading ? (
        <Spinner label="Loading orders" />
      ) : !orders?.length ? (
        <div className="mt-8">
          <EmptyState
            title={tab === 'purchase' ? 'No purchases yet' : 'No sales yet'}
            body={
              tab === 'purchase'
                ? 'Find a typeface, a template, or a piece of code worth keeping. Every purchase is protected by escrow.'
                : 'List your work in the studio and it will show up here when someone buys it.'
            }
            action={
              <Link to={tab === 'purchase' ? '/market' : '/studio'} className="btn btn-primary text-xs">
                {tab === 'purchase' ? 'Browse the market' : 'Open the studio'}
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-3">
          {orders.map((order) => {
            const other = tab === 'purchase' ? order.seller : order.buyer;
            return (
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="group card card-hover grid grid-cols-[56px_1fr_auto] items-center gap-4 p-3 sm:grid-cols-[64px_1fr_auto_auto] sm:gap-5"
              >
                <div className="cover aspect-[4/3] w-14 sm:w-16">
                  <img src={order.listing.coverUrl} alt="" width={160} height={120} loading="lazy" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold leading-tight tracking-[-0.01em]">
                    {order.listing.title}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-[var(--color-ink-soft)]">
                    {tab === 'purchase' ? 'from' : 'to'}{' '}
                    <span className="inline-flex items-center gap-1 align-middle">
                      <Avatar name={other.name} color={other.avatarColor} size="xs" />
                      {other.name}
                    </span>
                    <span className="text-[var(--color-ink-faint)]"> · {order.code}</span>
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="font-mono text-xs">{money(order.amountCents)}</p>
                  <p className="mt-0.5 text-[10px] text-[var(--color-ink-faint)]">
                    {dateShort(order.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={order.status} />
                  <span className="text-[var(--color-ink-faint)] transition group-hover:translate-x-0.5 group-hover:text-[var(--color-ink)]">
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
