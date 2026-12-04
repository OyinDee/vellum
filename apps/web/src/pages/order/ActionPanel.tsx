import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Order } from '@shared';
import { api, ApiError } from '../../lib/api';
import { money, dateLong } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { ErrorNote } from '../_shared';

type Action = 'pay' | 'deliver' | 'release' | 'refund' | 'dispute' | 'resolve' | 'cancel';

export function ActionPanel({ order }: { order: Order }) {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState('');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [note, setNote] = useState('');
  const [resolution, setResolution] = useState<'REFUND' | 'RELEASE'>('REFUND');

  const isBuyer = user?.id === order.buyer.id;
  const isSeller = user?.id === order.seller.id;

  const run = async (action: Action, fn: () => Promise<unknown>) => {
    setBusy(action);
    setError('');
    try {
      await fn();
      await queryClient.invalidateQueries({ queryKey: ['order', order.id] });
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      await queryClient.invalidateQueries({ queryKey: ['wallet'] });
      await queryClient.invalidateQueries({ queryKey: ['stats'] });
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'That action failed. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const success = (title: string, body: string) => push({ title, body, tone: 'success' });

  const pay = () =>
    run('pay', async () => {
      await api.orders.pay(order.id);
      success('Funds secured', `${money(order.amountCents)} is now held in escrow.`);
    });

  const deliver = () =>
    run('deliver', async () => {
      await api.orders.deliver(order.id);
      success('Delivered', 'The buyer can now inspect the files and release funds.');
    });

  const release = () =>
    run('release', async () => {
      await api.orders.release(order.id);
      success('Released', `You paid the creator ${money(order.sellerPayoutCents)}.`);
    });

  const refund = () =>
    run('refund', async () => {
      await api.orders.refund(order.id);
      success('Refunded', `${money(order.amountCents)} is back in your wallet.`);
    });

  const cancel = () =>
    run('cancel', async () => {
      await api.orders.cancel(order.id);
      push({ title: 'Order cancelled', tone: 'info' });
    });

  const openDispute = () =>
    run('dispute', async () => {
      await api.orders.dispute(order.id, note.trim());
      setDisputeOpen(false);
      setNote('');
      success('Dispute opened', 'Funds stay locked until both sides resolve it.');
    });

  const resolve = () =>
    run('resolve', async () => {
      await api.orders.resolve(order.id, resolution, note.trim());
      setResolveOpen(false);
      setNote('');
      success('Dispute resolved', resolution === 'RELEASE' ? 'Funds released to the creator.' : 'Funds refunded to the buyer.');
    });

  return (
    <div className="card p-6">
      <p className="mono-label">Next step</p>

      {order.status === 'PENDING_PAYMENT' && isBuyer && (
        <>
          <h3 className="mt-2 font-display text-2xl">Fund the escrow</h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            Nothing leaves your wallet until you confirm. This is your money, held for this order.
          </p>
          <button type="button" onClick={pay} disabled={busy !== null} className="btn btn-primary mt-4 w-full">
            {busy === 'pay' ? 'Securing…' : `Fund escrow · ${money(order.amountCents)}`}
          </button>
          <button type="button" onClick={cancel} disabled={busy !== null} className="btn btn-ghost mt-2 w-full text-xs">
            Cancel this order
          </button>
        </>
      )}

      {order.status === 'PENDING_PAYMENT' && isSeller && (
        <>
          <h3 className="mt-2 font-display text-2xl">Waiting on the buyer</h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            This order is not funded yet. Do not deliver until the money is in escrow.
          </p>
        </>
      )}

      {order.status === 'FUNDS_HELD' && isSeller && (
        <>
          <h3 className="mt-2 font-display text-2xl">The money is real. Deliver.</h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            {money(order.amountCents)} is held in escrow. Marking delivered starts the buyer’s
            3-day inspection window; then funds auto-release.
          </p>
          <button type="button" onClick={deliver} disabled={busy !== null} className="btn btn-primary mt-4 w-full">
            {busy === 'deliver' ? 'Marking delivered…' : 'Mark as delivered'}
          </button>
        </>
      )}

      {order.status === 'FUNDS_HELD' && isBuyer && (
        <>
          <h3 className="mt-2 font-display text-2xl">Protected and waiting</h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            The creator has your payment in escrow and has been asked to deliver. You can request a
            refund any time before delivery.
          </p>
          <button type="button" onClick={refund} disabled={busy !== null} className="btn btn-ghost mt-4 w-full text-xs">
            {busy === 'refund' ? 'Refunding…' : 'Request a refund'}
          </button>
        </>
      )}

      {order.status === 'DELIVERED' && isBuyer && (
        <>
          <h3 className="mt-2 font-display text-2xl">Inspect, then release.</h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            The files are unlocked below. When you are satisfied, release {money(order.sellerPayoutCents)} to
            the creator.
            {order.releaseDueAt && ` Auto-releases ${dateLong(order.releaseDueAt)}.`}
          </p>
          <button type="button" onClick={release} disabled={busy !== null} className="btn btn-primary mt-4 w-full">
            {busy === 'release' ? 'Releasing…' : `Release ${money(order.sellerPayoutCents)}`}
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={refund} disabled={busy !== null} className="btn btn-ghost text-xs">
              Refund
            </button>
            <button type="button" onClick={() => setDisputeOpen(true)} disabled={busy !== null} className="btn btn-ghost text-xs">
              Open dispute
            </button>
          </div>
        </>
      )}

      {order.status === 'DELIVERED' && isSeller && (
        <>
          <h3 className="mt-2 font-display text-2xl">In the buyer’s hands</h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            Delivered. Funds release when the buyer confirms, or automatically on{' '}
            {order.releaseDueAt ? dateLong(order.releaseDueAt) : 'the due date'}.
          </p>
        </>
      )}

      {order.status === 'DISPUTED' && (
        <>
          <h3 className="mt-2 font-display text-2xl">Funds are frozen</h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            Both sides can settle this together. Refund returns the money to the buyer; release pays
            the creator. Nothing moves until one of you chooses.
          </p>
          <button type="button" onClick={() => setResolveOpen(true)} className="btn btn-primary mt-4 w-full">
            Resolve dispute
          </button>
        </>
      )}

      {(order.status === 'RELEASED' || order.status === 'REFUNDED' || order.status === 'CANCELLED') && (
        <>
          <h3 className="mt-2 font-display text-2xl">
            {order.status === 'RELEASED' ? 'Complete' : order.status === 'REFUNDED' ? 'Refunded' : 'Cancelled'}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            {order.status === 'RELEASED'
              ? `Funds of ${money(order.sellerPayoutCents)} reached the creator. The license certificate is available below.`
              : 'No money moved. This order is closed.'}
          </p>
        </>
      )}

      {error && <div className="mt-3"><ErrorNote message={error} /></div>}

      <Modal open={disputeOpen} onClose={() => setDisputeOpen(false)} title="Open a dispute">
        <p className="text-sm leading-relaxed text-[var(--color-ink-soft)]">
          Tell the creator what is wrong. Funds stay locked in escrow while the dispute is open.
        </p>
        <label htmlFor="dispute-note" className="mono-label mt-4 block">
          What went wrong
        </label>
        <textarea
          id="dispute-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={4}
          className="field mt-2 resize-y text-sm"
          placeholder="The files do not match the preview…"
        />
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => setDisputeOpen(false)} className="btn btn-ghost flex-1 text-xs">
            Never mind
          </button>
          <button type="button" onClick={openDispute} disabled={busy !== null} className="btn btn-primary flex-1 text-xs">
            {busy === 'dispute' ? 'Opening…' : 'Open dispute'}
          </button>
        </div>
      </Modal>

      <Modal open={resolveOpen} onClose={() => setResolveOpen(false)} title="Resolve the dispute">
        <p className="text-sm leading-relaxed text-[var(--color-ink-soft)]">
          Agree the outcome with the other party first. This moves the money for good.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setResolution('REFUND')}
            className={`border p-3 text-left transition ${
              resolution === 'REFUND'
                ? 'border-[var(--color-ink)] bg-[var(--color-paper-2)]'
                : 'border-[var(--color-line)]'
            }`}
          >
            <span className="block text-xs font-medium">Refund buyer</span>
            <span className="mt-1 block font-mono text-[10px] text-[var(--color-ink-soft)]">
              {money(order.amountCents)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setResolution('RELEASE')}
            className={`border p-3 text-left transition ${
              resolution === 'RELEASE'
                ? 'border-[var(--color-ink)] bg-[var(--color-paper-2)]'
                : 'border-[var(--color-line)]'
            }`}
          >
            <span className="block text-xs font-medium">Release to creator</span>
            <span className="mt-1 block font-mono text-[10px] text-[var(--color-ink-soft)]">
              {money(order.sellerPayoutCents)}
            </span>
          </button>
        </div>
        <label htmlFor="resolve-note" className="mono-label mt-4 block">
          Note (optional)
        </label>
        <input
          id="resolve-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="field mt-2 text-sm"
          placeholder="What was agreed"
        />
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => setResolveOpen(false)} className="btn btn-ghost flex-1 text-xs">
            Cancel
          </button>
          <button type="button" onClick={resolve} disabled={busy !== null} className="btn btn-primary flex-1 text-xs">
            {busy === 'resolve' ? 'Settling…' : 'Settle dispute'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
