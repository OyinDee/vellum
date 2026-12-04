import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { money, dateTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { PageHeader, Spinner } from './_shared';

const TOP_UPS = [25, 50, 100, 250];
const KIND_LABEL: Record<string, string> = {
  TOPUP: 'Top-up',
  ESCROW_HOLD: 'Escrow hold',
  ESCROW_RELEASE: 'Escrow release',
  REFUND: 'Refund',
  FEE: 'Platform fee',
};

export default function Wallet() {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<number | null>(null);

  const { data: wallet, isLoading } = useQuery({ queryKey: ['wallet'], queryFn: api.wallet.get });

  if (!user) return null;

  const topUp = async (dollars: number) => {
    setBusy(dollars);
    try {
      await api.wallet.topUp(dollars * 100);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wallet'] }),
        queryClient.invalidateQueries({ queryKey: ['stats'] }),
        queryClient.invalidateQueries({ queryKey: ['auth'] }),
      ]);
      push({ title: `${money(dollars * 100)} added`, body: 'Sandbox credit — no card charged.', tone: 'success' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="page pt-10">
      <PageHeader eyebrow="Money" title={<>Your wallet.</>}>
        <p className="max-w-xs text-xs leading-relaxed text-[var(--color-ink-soft)]">
          Every movement is written to a ledger. Escrow holds are yours until you release them.
        </p>
      </PageHeader>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card p-7">
          <p className="mono-label">Available balance</p>
          <p className="mt-2 font-display text-6xl leading-none">
            {isLoading ? '—' : money(wallet?.balanceCents ?? 0)}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-[var(--color-ink-soft)]">
            Sandbox balance. Top up as often as you like — the money is simulated, the ledger is real.
          </p>
          <div className="mt-6">
            <p className="mono-label">Add demo credit</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {TOP_UPS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => topUp(amount)}
                  disabled={busy !== null}
                  className="btn btn-ghost px-2 text-xs"
                >
                  {busy === amount ? '…' : `+$${amount}`}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-5 border-t border-[var(--color-line)] pt-4 font-mono text-[9px] uppercase leading-relaxed tracking-[0.14em] text-[var(--color-ink-faint)]">
            With Stripe: payment intent → webhook confirms → balance credited. Swap the provider, keep the ledger.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between border-b border-[var(--color-line)] pb-3">
            <p className="mono-label">Ledger</p>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--color-ink-faint)]">
              {wallet?.entries.length ?? 0} entries
            </span>
          </div>

          {isLoading ? (
            <Spinner label="Loading ledger" />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {wallet?.entries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm">{KIND_LABEL[entry.kind] ?? entry.kind}</p>
                    <p className="truncate text-[11px] text-[var(--color-ink-soft)]">{entry.memo}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`font-mono text-sm ${entry.amountCents < 0 ? 'text-[var(--color-red)]' : 'text-[var(--color-green)]'}`}>
                      {entry.amountCents > 0 ? '+' : ''}
                      {money(entry.amountCents)}
                    </p>
                    <p className="text-[10px] text-[var(--color-ink-faint)]">{dateTime(entry.createdAt)}</p>
                  </div>
                </li>
              ))}
              {wallet?.entries.length === 0 && (
                <li className="py-8 text-center text-xs text-[var(--color-ink-soft)]">
                  No movements yet. Top up or buy something.
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
