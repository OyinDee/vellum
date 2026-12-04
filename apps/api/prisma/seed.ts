import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { LISTINGS, ORDERS, PASSWORD, USERS } from './seed-data';

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const ago = (n: number) => new Date(Date.now() - n);
const FEE_RATE = 0.05;

async function main() {
  console.log('Resetting Vellum data...');
  await prisma.$transaction([
    prisma.review.deleteMany(),
    prisma.escrowEvent.deleteMany(),
    prisma.order.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.walletEntry.deleteMany(),
    prisma.listing.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const users: Record<string, { id: string; name: string }> = {};
  for (const u of USERS) {
    const created = await prisma.user.create({
      data: {
        name: u.name,
        handle: u.handle,
        email: u.email,
        passwordHash,
        avatarColor: u.color,
        bio: u.bio,
        role: 'BOTH',
      },
    });
    users[u.handle] = { id: created.id, name: created.name };
    await prisma.walletEntry.create({
      data: {
        userId: created.id,
        kind: 'TOPUP',
        amountCents: 500_000,
        memo: 'Sandbox starting balance',
        createdAt: new Date('2026-11-01T09:00:00Z'),
      },
    });
  }

  const listings: { id: string; title: string; slug: string; sellerId: string; priceCents: number }[] = [];
  for (let i = 0; i < LISTINGS.length; i++) {
    const l = LISTINGS[i];
    const seller = users[l.seller];
    const slug =
      l.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55) +
      '-' + (1000 + i);
    const created = await prisma.listing.create({
      data: {
        title: l.title,
        slug,
        summary: l.summary,
        description: l.description,
        kind: l.kind,
        priceCents: l.priceCents,
        coverUrl: `/covers/${l.cover}.svg`,
        tags: JSON.stringify(l.tags),
        license: l.license,
        fileLabel: l.fileLabel,
        featured: l.featured,
        salesCount: l.salesBase,
        ratingAvg: l.ratingBase,
        ratingCount: l.ratingCountBase,
        sellerId: seller.id,
        createdAt: ago((LISTINGS.length - i) * 6 * DAY),
      },
    });
    listings.push({
      id: created.id,
      title: created.title,
      slug: created.slug,
      sellerId: created.sellerId,
      priceCents: created.priceCents,
    });
  }

  const releasedByListing = new Map<string, number>();

  for (let i = 0; i < ORDERS.length; i++) {
    const o = ORDERS[i];
    const listing = listings[o.listing];
    const buyer = users[o.buyer];
    const sellerId = listing.sellerId;
    const sellerName = Object.values(users).find((u) => u.id === sellerId)!.name;
    const amount = listing.priceCents;
    const fee = Math.round(amount * FEE_RATE);
    const payout = amount - fee;

    const created = ago(o.days * DAY + 3 * HOUR);
    const events: { kind: string; actorName: string; note: string; createdAt: Date }[] = [
      {
        kind: 'ORDER_CREATED',
        actorName: buyer.name,
        note: 'Order created. Funds not yet in escrow.',
        createdAt: created,
      },
    ];
    const pays = o.status !== 'PENDING_PAYMENT' && o.status !== 'CANCELLED';
    if (pays) {
      events.push({
        kind: 'FUNDS_HELD',
        actorName: buyer.name,
        note: 'Funds secured in escrow.',
        createdAt: new Date(created.getTime() + 2 * HOUR),
      });
    }
    if (['DELIVERED', 'RELEASED', 'DISPUTED'].includes(o.status)) {
      events.push({
        kind: 'DELIVERED',
        actorName: sellerName,
        note: 'Delivered. Buyer has the inspection window.',
        createdAt: new Date(created.getTime() + 2 * DAY),
      });
    }
    if (o.status === 'RELEASED') {
      events.push({
        kind: 'RELEASED',
        actorName: buyer.name,
        note: 'Buyer released funds to the creator.',
        createdAt: new Date(created.getTime() + 4 * DAY),
      });
    }
    if (o.status === 'REFUNDED') {
      events.push({
        kind: 'REFUNDED',
        actorName: buyer.name,
        note: 'Buyer requested a refund; escrow returned the funds.',
        createdAt: new Date(created.getTime() + 3 * DAY),
      });
    }
    if (o.status === 'DISPUTED') {
      events.push({
        kind: 'DISPUTE_OPENED',
        actorName: buyer.name,
        note: 'Posters arrived layered but the palette does not match the preview.',
        createdAt: new Date(created.getTime() + 3 * DAY),
      });
    }

    const releaseDueAt =
      o.status === 'DELIVERED'
        ? new Date(Date.now() + 1.4 * DAY)
        : o.status === 'DISPUTED'
          ? new Date(created.getTime() + 5 * DAY)
          : null;

    const order = await prisma.order.create({
      data: {
        code: `VLM-SEED-${(i + 1).toString().padStart(2, '0')}`,
        status: o.status,
        amountCents: amount,
        feeCents: fee,
        sellerPayoutCents: payout,
        license: o.license,
        releaseDueAt,
        listingId: listing.id,
        buyerId: buyer.id,
        sellerId,
        createdAt: created,
        events: { create: events },
      },
    });

    if (o.review) {
      await prisma.review.create({
        data: {
          orderId: order.id,
          listingId: listing.id,
          authorId: buyer.id,
          rating: o.review.rating,
          body: o.review.body,
          createdAt: new Date(created.getTime() + 5 * DAY),
        },
      });
    }

    if (pays) {
      await prisma.walletEntry.create({
        data: {
          userId: buyer.id,
          kind: 'ESCROW_HOLD',
          amountCents: -amount,
          memo: `Escrow hold for "${listing.title}"`,
          orderId: order.id,
          createdAt: new Date(created.getTime() + 2 * HOUR),
        },
      });
    }
    if (o.status === 'RELEASED') {
      await prisma.walletEntry.createMany({
        data: [
          {
            userId: sellerId,
            kind: 'ESCROW_RELEASE',
            amountCents: amount,
            memo: `Escrow released for "${listing.title}"`,
            orderId: order.id,
            createdAt: new Date(created.getTime() + 4 * DAY),
          },
          {
            userId: sellerId,
            kind: 'FEE',
            amountCents: -fee,
            memo: 'Platform fee (5%) on this sale',
            orderId: order.id,
            createdAt: new Date(created.getTime() + 4 * DAY),
          },
        ],
      });
      releasedByListing.set(listing.id, (releasedByListing.get(listing.id) ?? 0) + 1);
    }
    if (o.status === 'REFUNDED') {
      await prisma.walletEntry.create({
        data: {
          userId: buyer.id,
          kind: 'REFUND',
          amountCents: amount,
          memo: `Escrow refunded for "${listing.title}"`,
          orderId: order.id,
          createdAt: new Date(created.getTime() + 3 * DAY),
        },
      });
    }
  }

  // Recompute honest listing stats from seeded orders + real reviews.
  for (let i = 0; i < LISTINGS.length; i++) {
    const l = LISTINGS[i];
    const listing = listings[i];
    const reviews = await prisma.review.findMany({ where: { listingId: listing.id } });
    const reviewSum = reviews.reduce((s, r) => s + r.rating, 0);
    const totalCount = l.ratingCountBase + reviews.length;
    const avg = (l.ratingBase * l.ratingCountBase + reviewSum) / Math.max(1, totalCount);
    await prisma.listing.update({
      where: { id: listing.id },
      data: {
        salesCount: l.salesBase + (releasedByListing.get(listing.id) ?? 0),
        ratingAvg: Number(avg.toFixed(2)),
        ratingCount: totalCount,
      },
    });
  }

  // Honest wallet balances = starting credit + every ledger movement.
  const sums = await prisma.walletEntry.groupBy({
    by: ['userId'],
    _sum: { amountCents: true },
  });
  for (const s of sums) {
    await prisma.user.update({
      where: { id: s.userId },
      data: { balanceCents: s._sum.amountCents ?? 0 },
    });
  }

  const ada = users['ada'];
  const orders = await prisma.order.findMany({ orderBy: { createdAt: 'asc' } });
  const delivered = orders.find((o) => o.status === 'DELIVERED' && o.buyerId === ada.id);
  const held = orders.find((o) => o.status === 'FUNDS_HELD' && o.buyerId === ada.id);
  const disputed = orders.find((o) => o.status === 'DISPUTED' && o.buyerId === ada.id);

  await prisma.notification.createMany({
    data: [
      {
        userId: ada.id,
        kind: 'SYSTEM',
        title: 'Welcome to Vellum',
        body: 'Your sandbox wallet is loaded with demo credit. Every purchase is protected by escrow until you release it.',
        read: true,
        createdAt: ago(30 * DAY),
      },
      ...(delivered
        ? [{
            userId: ada.id,
            kind: 'ORDER',
            title: 'Your files are ready',
            body: 'Alto — Portfolio Template was delivered. Inspect it, then release funds to the creator.',
            orderId: delivered.id,
            read: false,
            createdAt: ago(2 * DAY),
          }]
        : []),
      ...(held
        ? [{
            userId: ada.id,
            kind: 'ORDER',
            title: 'Funds secured',
            body: 'Your payment for Relay — Realtime Notifications Kit is held in escrow.',
            orderId: held.id,
            read: false,
            createdAt: ago(1 * DAY),
          }]
        : []),
      ...(disputed
        ? [{
            userId: ada.id,
            kind: 'ORDER',
            title: 'Dispute opened',
            body: 'Your dispute for Quiet Grid — Poster Series is open. Funds stay locked until it is resolved.',
            orderId: disputed.id,
            read: true,
            createdAt: ago(3 * DAY),
          }]
        : []),
    ],
  });

  const mara = users['maravoss'];
  await prisma.notification.create({
    data: {
      userId: mara.id,
      kind: 'ORDER',
      title: 'You have been paid',
      body: '$84.55 was released to your wallet for Marlow Editorial Typeface.',
      read: false,
      createdAt: ago(20 * DAY),
    },
  });

  console.log(`Seeded ${USERS.length} users, ${LISTINGS.length} listings, ${ORDERS.length} orders.`);
  console.log('Sign in as ada@vellum.market / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
