import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { EscrowEvent, Order } from '@shared';
import { api, downloadOrderFile } from '../../lib/api';
import { money, dateLong, dateTime, timeAgo } from '../../lib/format';
import { Avatar } from '../../components/Avatar';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { ActionPanel } from './ActionPanel';
import { Spinner, Stars } from '../_shared';

const EVENT_LABEL: Record<string, string> = {
  ORDER_CREATED: 'Order placed',
  FUNDS_HELD: 'Funds secured in escrow',
  DELIVERED: 'Work delivered',
  RELEASE_REQUESTED: 'Release requested',
  RELEASED: 'Funds released to creator',
  REFUND_REQUESTED: 'Refund requested',
  REFUNDED: 'Refunded to buyer',
  DISPUTE_OPENED: 'Dispute opened',
  DISPUTE_RESOLVED: 'Dispute resolved',
  AUTO_RELEASED: 'Auto-released by escrow',
  CANCELLED: 'Order cancelled',
};

const ACTIVE_STEP: Record<Order['status'], number> = {
  PENDING_PAYMENT: 0,
  FUNDS_HELD: 0,
  DELIVERED: 2,
  RELEASED: 3,
  REFUNDED: 3,
  DISPUTED: 2,
  CANCELLED: 3,
};

function Timeline({ events }: { events: EscrowEvent[] }) {
  return (
    <ol className="relative">
      {events.map((event, i) => (
        <li key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
          {i < events.length - 1 && (
            <span className="absolute left-[7px] top-4 h-full w-px bg-[var(--color-line)]" aria-hidden="true" />
          )}
          <span
            className={`relative mt-1.5 h-[15px] w-[15px] shrink-0 rounded-full border-2 ${
              i === events.length - 1
                ? 'border-[var(--color-ink)] bg-[var(--color-ink)]'
                : 'border-[var(--color-line)] bg-[var(--color-paper)]'
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-medium">{EVENT_LABEL[event.kind] ?? event.kind}</p>
              <time
                dateTime={event.createdAt}
                className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-ink-faint)]"
                title={dateTime(event.createdAt)}
              >
                {timeAgo(event.createdAt)}
              </time>
            </div>
            {event.note && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-soft)]">{event.note}</p>
            )}
            {event.actorName && (
              <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[var(--color-ink-faint)]">
                by {event.actorName}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function ReviewCard({ order }: { order: Order }) {
  const queryClient = useQueryClient();
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  if (order.review) {
    return (
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <p className="mono-label">Your review</p>
          <Stars rating={order.review.rating} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-soft)]">{order.review.body}</p>
      </div>
    );
  }

  const submit = async () => {
    setBusy(true);
    try {
      await api.listings.review({ orderId: order.id, rating, body: body.trim() || 'Delivered as described.' });
      await queryClient.invalidateQueries({ queryKey: ['order', order.id] });
      push({ title: 'Review posted', tone: 'success' });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card p-5">
      <p className="mono-label">Rate this work</p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
        A review helps the next buyer and gives the creator something to stand on.
      </p>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline mt-4 text-xs">
        Write a review
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Review this work">
        <p className="text-sm text-[var(--color-ink-soft)]">{order.listing.title}</p>
        <div className="mt-4 flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onClick={() => setRating(n)}
              className={`flex h-10 w-10 items-center justify-center border text-lg ${
                n <= rating ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]' : 'border-[var(--color-line)]'
              }`}
            >
              ★
            </button>
          ))}
        </div>
        <label htmlFor="review-body" className="mono-label mt-5 block">
          Your review
        </label>
        <textarea
          id="review-body"
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="field mt-2 resize-y text-sm"
          placeholder="What did you get, and was it as described?"
        />
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost flex-1 text-xs">
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={busy} className="btn btn-primary flex-1 text-xs">
            {busy ? 'Posting…' : 'Post review'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default function OrderDetail() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const { push } = useToast();
  const [downloading, setDownloading] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => api.orders.detail(id),
  });

  if (isLoading) return <Spinner label="Opening the order" />;
  if (!order) {
    return (
      <div className="page py-24 text-center">
        <h1 className="text-4xl">Order not found.</h1>
        <Link to="/dashboard" className="btn btn-outline mt-5 inline-flex">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const isBuyer = user?.id === order.buyer.id;
  const unlocked = ['DELIVERED', 'RELEASED'].includes(order.status);
  const step = ACTIVE_STEP[order.status];

  const download = async () => {
    setDownloading(true);
    try {
      await downloadOrderFile(order.id, `${order.code}-license.txt`);
      push({ title: 'License certificate downloaded', tone: 'success' });
    } catch {
      push({ title: 'Download failed', body: 'Try again in a moment.', tone: 'error' });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="page pt-8">
      <nav className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]" aria-label="Breadcrumb">
        <Link to="/dashboard" className="hover:text-[var(--color-ink)]">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-[var(--color-ink-soft)]">{order.code}</span>
      </nav>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <StatusBadge status={order.status} />
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]">
          {order.code} · placed {dateLong(order.createdAt)}
        </span>
      </div>

      <div className="mt-3 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="cover h-24 w-32 shrink-0 border border-[var(--color-line)]">
              <img src={order.listing.coverUrl} alt="" width={320} height={240} />
            </div>
            <div>
              <h1 className="text-3xl leading-tight sm:text-4xl">
                <Link to={`/work/${order.listing.slug}`} className="link-underline">
                  {order.listing.title}
                </Link>
              </h1>
              <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                {order.license.toLowerCase()} license · {order.listing.fileLabel}
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-px border border-[var(--color-line)] bg-[var(--color-line)]">
            {['Fund escrow', 'Deliver', 'Release'].map((label, i) => (
              <div
                key={label}
                className={`p-3 ${i < step ? 'bg-[#e4f2eb]' : i === step ? 'bg-[#fdf6f8]' : 'bg-[#fffdf7]'}`}
              >
                <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--color-ink-faint)]">
                  Step {i + 1}
                </span>
                <p className="mt-1 text-xs font-medium">{label}</p>
              </div>
            ))}
          </div>

          {/* Deliverable */}
          <section className="mt-8 border-t border-[var(--color-line)] pt-6">
            <p className="mono-label">The deliverable</p>
            {unlocked ? (
              <div className="card mt-3 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="flex h-10 w-10 items-center justify-center border border-[var(--color-line)] font-mono text-[9px] uppercase">
                  TXT
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{order.listing.fileLabel}</p>
                  <p className="text-xs text-[var(--color-ink-soft)]">
                    License certificate · unlocked {unlocked ? 'now' : 'on delivery'}
                  </p>
                </div>
                <button type="button" onClick={download} disabled={downloading} className="btn btn-outline text-xs">
                  {downloading ? 'Downloading…' : 'Download'}
                </button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
                Files unlock when the creator marks this order delivered.
              </p>
            )}
          </section>

          {/* Escrow timeline */}
          <section className="mt-8 border-t border-[var(--color-line)] pt-6">
            <div className="flex items-baseline justify-between">
              <p className="mono-label">Escrow history</p>
              <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--color-ink-faint)]">
                every movement, recorded
              </span>
            </div>
            <div className="mt-5">
              <Timeline events={order.events} />
            </div>
          </section>

          {order.status === 'RELEASED' && isBuyer && (
            <section className="mt-2">
              <ReviewCard order={order} />
            </section>
          )}
        </div>

        {/* Side */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <ActionPanel order={order} />

          <div className="card p-5">
            <p className="mono-label">Summary</p>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--color-ink-soft)]">Price</dt>
                <dd className="font-mono">{money(order.amountCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--color-ink-soft)]">Platform fee (5%)</dt>
                <dd className="font-mono text-[var(--color-ink-faint)]">−{money(order.feeCents)}</dd>
              </div>
              <div className="flex justify-between border-t border-[var(--color-line)] pt-2">
                <dt className="text-[var(--color-ink-soft)]">Creator receives</dt>
                <dd className="font-mono">{money(order.sellerPayoutCents)}</dd>
              </div>
              {order.releaseDueAt && (
                <div className="flex justify-between border-t border-[var(--color-line)] pt-2">
                  <dt className="text-[var(--color-ink-soft)]">Auto-release</dt>
                  <dd className="font-mono">{dateLong(order.releaseDueAt)}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="card divide-y divide-[var(--color-line)]">
            {[
              { role: 'Buyer', party: order.buyer },
              { role: 'Creator', party: order.seller },
            ].map(({ role, party }) => (
              <Link key={role} to={`/creators/${party.handle}`} className="flex items-center gap-3 p-4 transition hover:bg-[var(--color-paper-2)]">
                <Avatar name={party.name} color={party.avatarColor} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-medium">{party.name}</p>
                  <p className="font-mono text-[10px] text-[var(--color-ink-soft)]">@{party.handle}</p>
                </div>
                <span className="ml-auto font-mono text-[9px] uppercase tracking-wider text-[var(--color-ink-faint)]">
                  {role}
                </span>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
