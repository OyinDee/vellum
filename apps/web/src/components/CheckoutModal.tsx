import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Listing } from '@shared';
import { api, ApiError } from '../lib/api';
import { money } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';
import { Modal } from './Modal';
import { EscrowSteps } from './EscrowSteps';
import { ErrorNote } from '../pages/_shared';

export function CheckoutModal({
  listing,
  open,
  onClose,
}: {
  listing: Listing;
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { data: wallet } = useQuery({
    queryKey: ['wallet'],
    queryFn: api.wallet.get,
    enabled: open && Boolean(user),
  });

  const fee = Math.round(listing.priceCents * 0.05);
  const balance = wallet?.balanceCents ?? user?.balanceCents ?? 0;
  const short = balance < listing.priceCents;

  const confirm = async () => {
    if (!user) {
      navigate(`/signin?next=/work/${listing.slug}`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const order = await api.orders.create(listing.id, listing.license);
      const paid = await api.orders.pay(order.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['wallet'] }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
      ]);
      push({
        title: 'Order placed',
        body: `${money(listing.priceCents)} is held until you confirm the download.`,
        tone: 'success',
      });
      onClose();
      navigate(`/orders/${paid.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Checkout failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Complete purchase">
      <div className="flex gap-4">
        <div className="cover h-20 w-24 shrink-0 border border-[var(--color-line)]">
          <img src={listing.coverUrl} alt="" width={240} height={200} />
        </div>
        <div className="min-w-0">
          <p className="font-display text-xl leading-tight">{listing.title}</p>
          <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
            by @{listing.seller.handle} · {listing.license.toLowerCase()} license
          </p>
          <p className="mt-2 font-mono text-sm">{money(listing.priceCents)}</p>
        </div>
      </div>

      <dl className="mt-5 space-y-2 border-y border-[var(--color-line)] py-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-[var(--color-ink-soft)]">Price</dt>
          <dd className="font-mono">{money(listing.priceCents)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[var(--color-ink-soft)]">Platform fee (paid by creator)</dt>
          <dd className="font-mono text-[var(--color-ink-faint)]">−{money(fee)}</dd>
        </div>
        <div className="flex justify-between border-t border-[var(--color-line)] pt-2">
          <dt className="font-medium">You pay now</dt>
          <dd className="font-mono font-medium">{money(listing.priceCents)}</dd>
        </div>
      </dl>

      <div className="mt-5">
        <p className="mono-label">What happens next</p>
        <div className="mt-3">
          <EscrowSteps active={0} />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between bg-[var(--color-paper-2)] px-3 py-2.5 text-xs">
        <span className="text-[var(--color-ink-soft)]">Wallet balance</span>
        <span className={`font-mono ${short ? 'text-[var(--color-red)]' : ''}`}>{money(balance)}</span>
      </div>

      {short && (
        <p className="mt-2 text-xs text-[var(--color-red)]">
          You need {money(listing.priceCents - balance)} more.{' '}
          <Link to="/wallet" className="underline" onClick={onClose}>
            Top up your wallet
          </Link>
          .
        </p>
      )}
      {error && <div className="mt-3"><ErrorNote message={error} /></div>}

      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          onClick={confirm}
          disabled={busy || short}
          className="btn btn-primary w-full"
        >
          {busy ? 'Processing…' : `Pay ${money(listing.priceCents)}`}
        </button>
        <p className="text-center text-[10px] leading-relaxed text-[var(--color-ink-faint)]">
          Sandbox money. No card is charged. Release or dispute any time from your orders.
        </p>
      </div>
    </Modal>
  );
}
