import type { OrderStatus } from '@shared';
import { ORDER_STATUS_LABEL } from '@shared';

const TONE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'text-[var(--color-amber)] bg-[#fbf3e2]',
  FUNDS_HELD: 'text-[var(--color-blue)] bg-[#e9edf9]',
  DELIVERED: 'text-[var(--color-violet)] bg-[#f1ecfb]',
  RELEASED: 'text-[var(--color-green)] bg-[#e4f2eb]',
  REFUNDED: 'text-[var(--color-ink-soft)] bg-[var(--color-paper-2)]',
  DISPUTED: 'text-[var(--color-red)] bg-[#fbeaea]',
  CANCELLED: 'text-[var(--color-ink-faint)] bg-[var(--color-paper-2)]',
};

export function StatusBadge({ status, className = '' }: { status: OrderStatus; className?: string }) {
  return (
    <span className={`badge ${TONE[status]} ${className}`}>
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}
