import { Prisma } from '@prisma/client';

export interface EscrowHoldInput {
  buyerId: string;
  sellerId: string;
  orderId: string;
  amountCents: number;
}

export interface EscrowReleaseInput extends EscrowHoldInput {
  payoutCents: number;
  feeCents: number;
}

export interface EscrowReference {
  provider: string;
  reference: string;
  at: Date;
}

/**
 * A payment provider only needs to move money around an escrow balance.
 * The default `SandboxEscrowProvider` moves demo credit between wallets.
 * To go live, add a StripeEscrowProvider (PaymentIntent + manual capture) or a
 * PaystackEscrowProvider (transaction + transfer) implementing this interface
 * and select it in OrdersModule through PAYMENT_PROVIDER.
 */
export interface EscrowProvider {
  readonly name: string;
  hold(tx: Prisma.TransactionClient, input: EscrowHoldInput): Promise<EscrowReference>;
  release(tx: Prisma.TransactionClient, input: EscrowReleaseInput): Promise<EscrowReference>;
  refund(tx: Prisma.TransactionClient, input: EscrowHoldInput): Promise<EscrowReference>;
}
