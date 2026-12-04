import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  EscrowHoldInput,
  EscrowProvider,
  EscrowReference,
  EscrowReleaseInput,
} from './escrow-provider';

let counter = 0;
const reference = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${(counter++).toString(36).padStart(2, '0')}`;

/**
 * Demo escrow backed by Vellum wallets.
 * Funds genuinely move: the buyer is debited on hold, the seller credited on
 * release (minus the platform fee), and the buyer credited on refund. Every
 * movement is written to the wallet ledger so the balance is auditable.
 */
@Injectable()
export class SandboxEscrowProvider implements EscrowProvider {
  readonly name = 'sandbox';

  async hold(tx: Prisma.TransactionClient, input: EscrowHoldInput): Promise<EscrowReference> {
    const buyer = await tx.user.findUniqueOrThrow({ where: { id: input.buyerId } });
    if (buyer.balanceCents < input.amountCents) {
      throw new BadRequestException('Your wallet balance is too low. Top up and try again.');
    }
    await tx.user.update({
      where: { id: input.buyerId },
      data: { balanceCents: { decrement: input.amountCents } },
    });
    await tx.walletEntry.create({
      data: {
        userId: input.buyerId,
        kind: 'ESCROW_HOLD',
        amountCents: -input.amountCents,
        memo: 'Funds moved into escrow',
        orderId: input.orderId,
      },
    });
    return { provider: this.name, reference: reference('hold'), at: new Date() };
  }

  async release(tx: Prisma.TransactionClient, input: EscrowReleaseInput): Promise<EscrowReference> {
    await tx.user.update({
      where: { id: input.sellerId },
      data: { balanceCents: { increment: input.payoutCents } },
    });
    await tx.walletEntry.createMany({
      data: [
        {
          userId: input.sellerId,
          kind: 'ESCROW_RELEASE',
          amountCents: input.amountCents,
          memo: 'Escrow released for your sale',
          orderId: input.orderId,
        },
        {
          userId: input.sellerId,
          kind: 'FEE',
          amountCents: -input.feeCents,
          memo: 'Platform fee (5%) on this sale',
          orderId: input.orderId,
        },
      ],
    });
    return { provider: this.name, reference: reference('rel'), at: new Date() };
  }

  async refund(tx: Prisma.TransactionClient, input: EscrowHoldInput): Promise<EscrowReference> {
    await tx.user.update({
      where: { id: input.buyerId },
      data: { balanceCents: { increment: input.amountCents } },
    });
    await tx.walletEntry.create({
      data: {
        userId: input.buyerId,
        kind: 'REFUND',
        amountCents: input.amountCents,
        memo: 'Escrow refunded to your wallet',
        orderId: input.orderId,
      },
    });
    return { provider: this.name, reference: reference('ref'), at: new Date() };
  }

  async topUp(tx: Prisma.TransactionClient, userId: string, amountCents: number): Promise<number> {
    const updated = await tx.user.update({
      where: { id: userId },
      data: { balanceCents: { increment: amountCents } },
    });
    await tx.walletEntry.create({
      data: {
        userId,
        kind: 'TOPUP',
        amountCents,
        memo: 'Sandbox top-up',
      },
    });
    return updated.balanceCents;
  }
}
