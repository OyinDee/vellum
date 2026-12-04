import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { money, compactNumber } from '../lib/format';
import { PageHeader, Spinner, ErrorNote, ArrowRight } from './_shared';

type Totals = {
  grossCents: number;
  netCents: number;
  feeCents: number;
  inEscrowCents: number;
  refundedCents: number;
  unitsSold: number;
  avgOrderCents: number;
  rating: number | null;
  reviewCount: number;
  returnRate: number;
};

type Month = { key: string; label: string; grossCents: number; netCents: number; units: number };
type KindRow = { kind: string; label: string; units: number; grossCents: number };
type TopListing = {
  id: string;
  title: string;
  slug: string;
  coverUrl: string;
  units: number;
  grossCents: number;
};
type MixRow = { status: string; count: number; amountCents: number };
type RecentOrder = {
  id: string;
  code: string;
  status: string;
  amountCents: number;
  sellerPayoutCents: number;
  createdAt: string;
  buyer: { name: string; handle: string };
  listing: { title: string; coverUrl: string };
};

type Analytics = {
  totals: Totals;
  monthly: Month[];
  byKind: KindRow[];
  topListings: TopListing[];
  statusMix: MixRow[];
  recent: RecentOrder[];
};

const STATUS_TONE: Record<string, string> = {
  FUNDS_HELD: 'var(--color-blue)',
  DELIVERED: 'var(--color-violet)',
  RELEASED: 'var(--color-green)',
  DISPUTED: 'var(--color-red)',
  REFUNDED: 'var(--color-amber)',
  PENDING: 'var(--color-ink-faint)',
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Awaiting payment',
  FUNDS_HELD: 'In escrow',
  DELIVERED: 'Delivered',
  RELEASED: 'Released',
  DISPUTED: 'Disputed',
  REFUNDED: 'Refunded',
  CANCELLED: 'Cancelled',
};

function Kpi({
  label,
  value,
  note,
  tone,
  delay = 0,
}: {
  label: string;
  value: string;
  note: string;
  tone: string;
  delay?: number;
}) {
  return (
    <div
      className="card card-hover reveal relative overflow-hidden p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className="absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-[0.18] blur-2xl"
        style={{ background: tone }}
        aria-hidden="true"
      />
      <p className="mono-label">{label}</p>
      <p className="mt-3 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em]">
        {value}
      </p>
      <p className="mt-2 text-xs text-[var(--color-ink-soft)]">{note}</p>
    </div>
  );
}

export default function Analytics() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics', 'seller'],
    queryFn: () => api.analytics.seller() as Promise<Analytics>,
  });

  if (isLoading) return <Spinner label="Counting the ledger" />;
  if (error || !data) return <ErrorNote message="Could not load your analytics." />;

  const { totals, monthly, byKind, topListings, statusMix, recent } = data;
  const peak = Math.max(...monthly.map((m) => m.netCents), 1);
  const kindPeak = Math.max(...byKind.map((k) => k.grossCents), 1);

  return (
    <div className="page py-10">
      <PageHeader eyebrow="Studio — analytics" title={<>Money, measured.</>}>
        <Link to="/studio" className="btn btn-ghost">
          Back to studio <ArrowRight />
        </Link>
      </PageHeader>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Net earned"
          value={money(totals.netCents)}
          note={`${money(totals.feeCents)} platform fee · ${money(totals.grossCents)} gross`}
          tone="var(--color-green)"
        />
        <Kpi
          label="In escrow now"
          value={money(totals.inEscrowCents)}
          note="Held until buyers release"
          tone="var(--color-blue)"
          delay={70}
        />
        <Kpi
          label="Units sold"
          value={compactNumber(totals.unitsSold)}
          note={`${money(totals.avgOrderCents)} average ticket`}
          tone="var(--color-violet)"
          delay={140}
        />
        <Kpi
          label="Reputation"
          value={totals.rating ? `${totals.rating.toFixed(1)} ★` : '—'}
          note={`${totals.reviewCount} reviews · ${(totals.returnRate * 100).toFixed(1)}% refunded`}
          tone="var(--color-pink)"
          delay={210}
        />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        {/* Revenue chart */}
        <section className="card p-6">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="mono-label">Last six months</p>
              <h2 className="mt-2 text-2xl">Released revenue</h2>
            </div>
            <span className="rounded-full bg-[var(--color-green)]/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--color-green)]">
              net of fees
            </span>
          </div>

          <div className="mt-8 flex h-64 items-end gap-3">
            {monthly.map((m) => {
              const height = Math.max(4, Math.round((m.netCents / peak) * 100));
              return (
                <div key={m.key} className="group flex h-full flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-[10px] text-[var(--color-ink-faint)] opacity-0 transition group-hover:opacity-100">
                    {m.netCents > 0 ? money(m.netCents) : '—'}
                  </span>
                  <div className="relative w-full flex-1 rounded-t-lg bg-[var(--color-paper-2)]/50">
                    <div
                      className="absolute inset-x-0 bottom-0 rounded-t-lg bg-gradient-to-t from-[var(--color-blue-ink)] via-[var(--color-blue)] to-[var(--color-violet)] transition-all duration-700 ease-out group-hover:brightness-110"
                      style={{ height: `${height}%` }}
                      title={`${m.label}: ${money(m.netCents)} · ${m.units} units`}
                    />
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--color-ink-soft)]">
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Escrow pipeline */}
        <section className="card p-6">
          <p className="mono-label">Pipeline</p>
          <h2 className="mt-2 text-2xl">Where orders sit</h2>
          <ul className="mt-5 space-y-3">
            {statusMix.length === 0 && (
              <li className="text-sm text-[var(--color-ink-soft)]">No orders yet.</li>
            )}
            {statusMix.map((row) => (
              <li key={row.status} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: STATUS_TONE[row.status] ?? 'var(--color-ink-faint)' }}
                  />
                  {STATUS_LABEL[row.status] ?? row.status}
                </span>
                <span className="flex items-baseline gap-3">
                  <span className="font-mono text-[11px] text-[var(--color-ink-soft)]">
                    {money(row.amountCents)}
                  </span>
                  <span className="rounded-full bg-[var(--color-paper-2)] px-2 py-0.5 font-mono text-[10px]">
                    {row.count}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        {/* Category mix */}
        <section className="card p-6">
          <p className="mono-label">Category mix</p>
          <h2 className="mt-2 text-2xl">What sells</h2>
          <ul className="mt-5 space-y-4">
            {byKind.length === 0 && (
              <li className="text-sm text-[var(--color-ink-soft)]">Nothing released yet.</li>
            )}
            {byKind.map((k) => (
              <li key={k.kind}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{k.label}</span>
                  <span className="font-mono text-[11px] text-[var(--color-ink-soft)]">
                    {money(k.grossCents)} · {k.units}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--color-paper-2)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--color-pink)] to-[var(--color-violet)] transition-all duration-700"
                    style={{ width: `${Math.max(4, (k.grossCents / kindPeak) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Top listings */}
        <section className="card p-6">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="mono-label">Best performers</p>
              <h2 className="mt-2 text-2xl">Top works</h2>
            </div>
            <Link to="/studio" className="link-underline font-mono text-[10px] uppercase tracking-[0.12em]">
              Manage
            </Link>
          </div>
          <ul className="mt-5 divide-y divide-[var(--color-line)]">
            {topListings.length === 0 && (
              <li className="py-3 text-sm text-[var(--color-ink-soft)]">No sales yet.</li>
            )}
            {topListings.map((l, i) => (
              <li key={l.id}>
                <Link
                  to={`/work/${l.slug}`}
                  className="group flex items-center gap-3 py-3 transition hover:opacity-80"
                >
                  <span className="font-mono text-[10px] text-[var(--color-ink-faint)]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="cover h-11 w-14 shrink-0">
                    <img src={l.coverUrl} alt="" width={120} height={90} loading="lazy" />
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.title}</span>
                  <span className="shrink-0 text-right">
                    <span className="block font-mono text-[11px]">{money(l.grossCents)}</span>
                    <span className="block text-[10px] text-[var(--color-ink-faint)]">
                      {l.units} sold
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Recent activity */}
      <section className="card mt-6 overflow-hidden">
        <div className="flex items-baseline justify-between p-6 pb-4">
          <div>
            <p className="mono-label">Latest</p>
            <h2 className="mt-2 text-2xl">Recent orders</h2>
          </div>
          <Link to="/dashboard" className="link-underline font-mono text-[10px] uppercase tracking-[0.12em]">
            All orders
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-y border-[var(--color-line)] bg-[var(--color-paper-2)]/60 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--color-ink-soft)]">
                <th className="px-6 py-3 font-normal">Order</th>
                <th className="px-3 py-3 font-normal">Work</th>
                <th className="px-3 py-3 font-normal">Buyer</th>
                <th className="px-3 py-3 font-normal">Status</th>
                <th className="px-6 py-3 text-right font-normal">Net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]">
              {recent.map((o) => (
                <tr key={o.id} className="transition hover:bg-[var(--color-paper-2)]/40">
                  <td className="px-6 py-3">
                    <Link to={`/orders/${o.id}`} className="font-mono text-[11px] link-underline">
                      {o.code}
                    </Link>
                  </td>
                  <td className="max-w-[220px] truncate px-3 py-3">{o.listing.title}</td>
                  <td className="px-3 py-3 text-[var(--color-ink-soft)]">@{o.buyer.handle}</td>
                  <td className="px-3 py-3">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em]"
                      style={{
                        color: STATUS_TONE[o.status] ?? 'var(--color-ink-soft)',
                        background: 'color-mix(in srgb, currentColor 10%, transparent)',
                      }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {STATUS_LABEL[o.status] ?? o.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right font-mono text-[11px]">
                    {money(o.sellerPayoutCents)}
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-[var(--color-ink-soft)]">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
