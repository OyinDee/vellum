import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { EscrowProvider } from '../payments/escrow-provider';
import { CreateOrderDto, ResolveDisputeDto } from './orders.dto';

const FEE_RATE = 0.05;
const HOLD_DAYS = Number(process.env.ESCROW_HOLD_DAYS || 3);

const PARTY = { id: true, name: true, handle: true, avatarColor: true } as const;

const ORDER_INCLUDE = {
  listing: {
    select: { id: true, title: true, slug: true, coverUrl: true, kind: true, fileLabel: true },
  },
  buyer: { select: PARTY },
  seller: { select: PARTY },
  events: { orderBy: { createdAt: 'asc' as const } },
  review: { include: { author: { select: PARTY } } },
} satisfies Prisma.OrderInclude;

const money = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

function orderCode() {
  return `VLM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

@Injectable()
export class OrdersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Escrow');
  private timer?: NodeJS.Timeout;
  private sweeping = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    @Inject('ESCROW_PROVIDER') private readonly escrow: EscrowProvider,
  ) {}

  onModuleInit() {
    // Sweep for delivered orders whose inspection window has elapsed.
    this.timer = setInterval(() => void this.autoRelease(), 60_000);
    setTimeout(() => void this.autoRelease(), 8_000);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async notify(userId: string, title: string, body: string, orderId?: string) {
    try {
      await this.notifications.push(userId, title, body, orderId);
    } catch (err) {
      this.logger.warn(`Notification failed: ${(err as Error).message}`);
    }
  }

  private event(
    tx: Prisma.TransactionClient,
    orderId: string,
    kind: string,
    actorName: string | null,
    note?: string,
  ) {
    return tx.escrowEvent.create({ data: { orderId, kind, actorName, note } });
  }

  private async detail(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
    if (!order) throw new NotFoundException('That order does not exist.');
    return order;
  }

  private async loadForParty(id: string, userId: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
    if (!order) throw new NotFoundException('That order does not exist.');
    if (order.buyerId !== userId && order.sellerId !== userId) {
      throw new ForbiddenException('This order is not yours.');
    }
    return order;
  }

  async create(buyerId: string, dto: CreateOrderDto) {
    const listing = await this.prisma.listing.findUnique({
      where: { id: dto.listingId },
      include: { seller: { select: PARTY } },
    });
    if (!listing) throw new NotFoundException('That listing does not exist.');
    if (listing.sellerId === buyerId) {
      throw new BadRequestException('You cannot buy your own work.');
    }

    const feeCents = Math.round(listing.priceCents * FEE_RATE);
    const sellerPayoutCents = listing.priceCents - feeCents;

    let code = orderCode();
    while (await this.prisma.order.findUnique({ where: { code } })) code = orderCode();

    const buyer = await this.prisma.user.findUniqueOrThrow({ where: { id: buyerId } });

    const order = await this.prisma.order.create({
      data: {
        code,
        status: 'PENDING_PAYMENT',
        amountCents: listing.priceCents,
        feeCents,
        sellerPayoutCents,
        license: dto.license || 'COMMERCIAL',
        listingId: listing.id,
        buyerId,
        sellerId: listing.sellerId,
        events: {
          create: {
            kind: 'ORDER_CREATED',
            actorName: buyer.name,
            note: 'Order created. Funds not yet in escrow.',
          },
        },
      },
      include: ORDER_INCLUDE,
    });

    await this.notify(
      buyerId,
      'Order created',
      `Fund escrow for "${listing.title}" to start the purchase.`,
      order.id,
    );

    return order;
  }

  async pay(buyerId: string, id: string) {
    const current = await this.loadForParty(id, buyerId);
    if (current.buyerId !== buyerId) throw new ForbiddenException('Only the buyer can fund this order.');
    if (current.status !== 'PENDING_PAYMENT') {
      throw new BadRequestException('This order is not awaiting payment.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await this.escrow.hold(tx, {
        buyerId,
        sellerId: current.sellerId,
        orderId: id,
        amountCents: current.amountCents,
      });
      await this.event(tx, id, 'FUNDS_HELD', current.buyer.name, 'Funds secured in escrow.');
      return tx.order.update({
        where: { id },
        data: { status: 'FUNDS_HELD' },
        include: ORDER_INCLUDE,
      });
    });

    await this.notify(
      current.sellerId,
      'Escrow funded',
      `${current.buyer.name} funded ${money(current.amountCents)} for "${current.listing.title}". Deliver the files now.`,
      id,
    );
    await this.notify(
      buyerId,
      'Funds secured',
      `${money(current.amountCents)} is held in escrow. You are protected until you release.`,
      id,
    );

    return updated;
  }

  async deliver(sellerId: string, id: string) {
    const current = await this.loadForParty(id, sellerId);
    if (current.sellerId !== sellerId) {
      throw new ForbiddenException('Only the seller can mark this delivered.');
    }
    if (current.status !== 'FUNDS_HELD') {
      throw new BadRequestException('Funds must be in escrow before delivering.');
    }

    const releaseDueAt = new Date(Date.now() + HOLD_DAYS * 24 * 60 * 60 * 1000);
    const updated = await this.prisma.$transaction(async (tx) => {
      await this.event(
        tx,
        id,
        'DELIVERED',
        current.seller.name,
        `Delivered. Auto-releases ${releaseDueAt.toDateString()} unless the buyer acts.`,
      );
      return tx.order.update({
        where: { id },
        data: { status: 'DELIVERED', releaseDueAt },
        include: ORDER_INCLUDE,
      });
    });

    await this.notify(
      current.buyerId,
      'Your files are ready',
      `"${current.listing.title}" was delivered. Inspect it, then release ${money(current.sellerPayoutCents)} to the creator.`,
      id,
    );

    return updated;
  }

  private async settle(
    id: string,
    resolution: 'RELEASE' | 'REFUND',
    actorName: string,
    eventKind: 'RELEASED' | 'REFUNDED' | 'AUTO_RELEASED' | 'DISPUTE_RESOLVED',
    note: string,
  ) {
    const current = await this.prisma.order.findUniqueOrThrow({
      where: { id },
      include: ORDER_INCLUDE,
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      if (resolution === 'RELEASE') {
        await this.escrow.release(tx, {
          buyerId: current.buyerId,
          sellerId: current.sellerId,
          orderId: id,
          amountCents: current.amountCents,
          payoutCents: current.sellerPayoutCents,
          feeCents: current.feeCents,
        });
        await tx.listing.update({
          where: { id: current.listingId },
          data: { salesCount: { increment: 1 } },
        });
      } else {
        await this.escrow.refund(tx, {
          buyerId: current.buyerId,
          sellerId: current.sellerId,
          orderId: id,
          amountCents: current.amountCents,
        });
      }
      await this.event(tx, id, eventKind, actorName, note);
      return tx.order.update({
        where: { id },
        data: { status: resolution === 'RELEASE' ? 'RELEASED' : 'REFUNDED', releaseDueAt: null },
        include: ORDER_INCLUDE,
      });
    });

    return updated;
  }

  async release(buyerId: string, id: string) {
    const current = await this.loadForParty(id, buyerId);
    if (current.buyerId !== buyerId) throw new ForbiddenException('Only the buyer can release funds.');
    if (current.status !== 'DELIVERED') {
      throw new BadRequestException('You can release once the work has been delivered.');
    }

    const updated = await this.settle(
      id,
      'RELEASE',
      current.buyer.name,
      'RELEASED',
      'Buyer released funds to the creator.',
    );

    await this.notify(
      current.sellerId,
      'You have been paid',
      `${money(current.sellerPayoutCents)} was released to your wallet for "${current.listing.title}".`,
      id,
    );
    await this.notify(
      buyerId,
      'Purchase complete',
      `Escrow released. You now own "${current.listing.title}" under the ${current.license.toLowerCase()} license.`,
      id,
    );

    return updated;
  }

  async refund(buyerId: string, id: string) {
    const current = await this.loadForParty(id, buyerId);
    if (current.buyerId !== buyerId) throw new ForbiddenException('Only the buyer can request a refund.');
    if (!['FUNDS_HELD', 'DELIVERED'].includes(current.status)) {
      throw new BadRequestException('This order can no longer be refunded.');
    }

    const updated = await this.settle(
      id,
      'REFUND',
      current.buyer.name,
      'REFUNDED',
      'Buyer requested a refund; escrow returned the funds.',
    );

    await this.notify(
      current.sellerId,
      'Order refunded',
      `${money(current.amountCents)} was returned to the buyer for "${current.listing.title}".`,
      id,
    );
    await this.notify(
      buyerId,
      'Refund issued',
      `${money(current.amountCents)} is back in your wallet.`,
      id,
    );

    return updated;
  }

  async openDispute(buyerId: string, id: string, note?: string) {
    const current = await this.loadForParty(id, buyerId);
    if (current.buyerId !== buyerId) throw new ForbiddenException('Only the buyer can open a dispute.');
    if (current.status !== 'DELIVERED') {
      throw new BadRequestException('Disputes open after delivery, while funds are still in escrow.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await this.event(
        tx,
        id,
        'DISPUTE_OPENED',
        current.buyer.name,
        note?.trim() || 'Buyer opened a dispute. Funds stay locked until resolved.',
      );
      return tx.order.update({
        where: { id },
        data: { status: 'DISPUTED' },
        include: ORDER_INCLUDE,
      });
    });

    await this.notify(
      current.sellerId,
      'Dispute opened',
      `${current.buyer.name} disputed "${current.listing.title}". Resolve it together, or issue a refund.`,
      id,
    );

    return updated;
  }

  async resolve(userId: string, id: string, dto: ResolveDisputeDto) {
    const current = await this.loadForParty(id, userId);
    if (current.status !== 'DISPUTED') {
      throw new BadRequestException('This order is not in dispute.');
    }
    const actorName =
      current.buyerId === userId ? current.buyer.name : current.seller.name;

    const updated = await this.settle(
      id,
      dto.resolution,
      actorName,
      'DISPUTE_RESOLVED',
      dto.note?.trim() || `Dispute settled: ${dto.resolution.toLowerCase()}.`,
    );

    const counterpartyId = current.buyerId === userId ? current.sellerId : current.buyerId;
    await this.notify(
      counterpartyId,
      'Dispute resolved',
      dto.resolution === 'REFUND'
        ? `${money(current.amountCents)} was refunded to the buyer.`
        : `${money(current.sellerPayoutCents)} was released to the creator.`,
      id,
    );

    return updated;
  }

  async cancel(buyerId: string, id: string) {
    const current = await this.loadForParty(id, buyerId);
    if (current.buyerId !== buyerId) throw new ForbiddenException('Only the buyer can cancel.');
    if (current.status !== 'PENDING_PAYMENT') {
      throw new BadRequestException('Only unpaid orders can be cancelled.');
    }
    return this.prisma.$transaction(async (tx) => {
      await this.event(tx, id, 'CANCELLED', current.buyer.name, 'Cancelled before payment.');
      return tx.order.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: ORDER_INCLUDE,
      });
    });
  }

  async autoRelease() {
    if (this.sweeping) return;
    this.sweeping = true;
    try {
      const due = await this.prisma.order.findMany({
        where: { status: 'DELIVERED', releaseDueAt: { lte: new Date() } },
        include: ORDER_INCLUDE,
      });
      for (const order of due) {
        try {
          await this.settle(
            order.id,
            'RELEASE',
            'Vellum escrow',
            'AUTO_RELEASED',
            'Inspection window elapsed. Escrow released automatically.',
          );
          await this.notify(
            order.sellerId,
            'Escrow auto-released',
            `${money(order.sellerPayoutCents)} was released for "${order.listing.title}".`,
            order.id,
          );
          await this.notify(
            order.buyerId,
            'Inspection window closed',
            `"${order.listing.title}" was auto-released to the creator.`,
            order.id,
          );
        } catch (err) {
          this.logger.error(`Auto-release failed for ${order.code}: ${(err as Error).message}`);
        }
      }
    } finally {
      this.sweeping = false;
    }
  }

  async listForUser(userId: string, role?: string) {
    const where: Prisma.OrderWhereInput =
      role === 'seller' ? { sellerId: userId } : role === 'buyer' ? { buyerId: userId } : {
        OR: [{ sellerId: userId }, { buyerId: userId }],
      };
    const orders = await this.prisma.order.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: ORDER_INCLUDE,
    });
    return orders.map((o) => ({
      ...o,
      direction: o.sellerId === userId ? 'sale' : 'purchase',
    }));
  }

  async get(userId: string, id: string) {
    return this.loadForParty(id, userId);
  }

  async download(userId: string, id: string) {
    const order = await this.loadForParty(id, userId);
    if (!['DELIVERED', 'RELEASED'].includes(order.status)) {
      throw new ForbiddenException('Files unlock once the creator marks the order delivered.');
    }
    return order;
  }

  async wallet(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { balanceCents: true },
    });
    const entries = await this.prisma.walletEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { balanceCents: user.balanceCents, entries };
  }

  /**
   * Sandbox top-up. With Stripe or Paystack this becomes:
   * create a payment intent -> return client secret -> confirm by webhook.
   */
  async topUp(userId: string, amountCents: number) {
    const balanceCents = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { balanceCents: { increment: amountCents } },
      });
      await tx.walletEntry.create({
        data: {
          userId,
          kind: 'TOPUP',
          amountCents,
          memo: `Sandbox top-up of ${money(amountCents)}`,
        },
      });
      return updated.balanceCents;
    });
    return { balanceCents };
  }
}
