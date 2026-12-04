import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const IN_FLIGHT = ['FUNDS_HELD', 'DELIVERED', 'DISPUTED'] as const;
const BOOKED = ['DELIVERED', 'RELEASED'] as const;

const KIND_LABEL: Record<string, string> = {
  TEMPLATE: 'Templates',
  CODE: 'Code',
  ART: 'Art',
  AUDIO: 'Audio',
  EBOOK: 'Ebooks',
  FONT: 'Fonts',
  ASSET_PACK: 'Asset packs',
};

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async forSeller(sellerId: string) {
    const orders = await this.prisma.order.findMany({
      where: { sellerId },
      include: {
        listing: { select: { id: true, title: true, coverUrl: true, kind: true, slug: true } },
        buyer: { select: { id: true, name: true, handle: true, avatarColor: true } },
        // Revenue is recognised when the buyer released, not when the row was touched.
        events: {
          where: { kind: 'RELEASED' },
          select: { createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let grossCents = 0;
    let netCents = 0;
    let inEscrowCents = 0;
    let unitsSold = 0;
    let refundedCents = 0;

    const monthly = new Map<string, { gross: number; net: number; units: number; refunded: number }>();
    const byKind = new Map<string, { units: number; gross: number }>();
    const byListing = new Map<
      string,
      { id: string; title: string; slug: string; coverUrl: string; units: number; gross: number }
    >();
    const statusMix = new Map<string, { count: number; amountCents: number }>();

    // Six months of history, oldest first, so the chart always has a full axis.
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthly.set(monthKey(d), { gross: 0, net: 0, units: 0, refunded: 0 });
    }

    for (const order of orders) {
      const mix = statusMix.get(order.status) ?? { count: 0, amountCents: 0 };
      mix.count += 1;
      mix.amountCents += order.amountCents;
      statusMix.set(order.status, mix);

      if ((IN_FLIGHT as readonly string[]).includes(order.status)) {
        inEscrowCents += order.amountCents;
      }
      if (order.status === 'REFUNDED') {
        refundedCents += order.amountCents;
      }
      if ((BOOKED as readonly string[]).includes(order.status)) {
        unitsSold += 1;
      }
      if (order.status !== 'RELEASED') continue;

      grossCents += order.amountCents;
      netCents += order.sellerPayoutCents;

      const key = monthKey(order.events[0]?.createdAt ?? order.updatedAt);
      const bucket = monthly.get(key) ?? { gross: 0, net: 0, units: 0, refunded: 0 };
      bucket.gross += order.amountCents;
      bucket.net += order.sellerPayoutCents;
      bucket.units += 1;
      monthly.set(key, bucket);

      const kind = order.listing.kind;
      const kindRow = byKind.get(kind) ?? { units: 0, gross: 0 };
      kindRow.units += 1;
      kindRow.gross += order.amountCents;
      byKind.set(kind, kindRow);

      const listingRow = byListing.get(order.listing.id) ?? {
        id: order.listing.id,
        title: order.listing.title,
        slug: order.listing.slug,
        coverUrl: order.listing.coverUrl,
        units: 0,
        gross: 0,
      };
      listingRow.units += 1;
      listingRow.gross += order.amountCents;
      byListing.set(order.listing.id, listingRow);
    }

    // Recharts-free series: last six months, labelled for humans.
    const monthlySeries = [...monthly.entries()].map(([key, v]) => {
      const [y, m] = key.split('-').map(Number);
      return {
        key,
        label: new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'short' }),
        grossCents: v.gross,
        netCents: v.net,
        units: v.units,
      };
    });

    // Delivered-but-unreleased orders count toward units, so the average
    // ticket uses booked units and booked gross consistently.
    const avgOrderCents = unitsSold > 0 ? Math.round(grossCents / Math.max(1, unitsSold)) : 0;

    const rating = await this.prisma.review.aggregate({
      where: { order: { sellerId } },
      _avg: { rating: true },
      _count: true,
    });

    return {
      totals: {
        grossCents,
        netCents,
        feeCents: grossCents - netCents,
        inEscrowCents,
        refundedCents,
        unitsSold,
        avgOrderCents,
        rating: rating._avg.rating ?? null,
        reviewCount: rating._count,
        returnRate: grossCents > 0 ? refundedCents / (grossCents + refundedCents) : 0,
      },
      monthly: monthlySeries,
      byKind: [...byKind.entries()]
        .map(([kind, v]) => ({
          kind,
          label: KIND_LABEL[kind] ?? kind,
          units: v.units,
          grossCents: v.gross,
        }))
        .sort((a, b) => b.grossCents - a.grossCents),
      topListings: [...byListing.values()]
        .sort((a, b) => b.gross - a.gross)
        .slice(0, 5)
        .map((l) => ({ ...l, grossCents: l.gross })),
      statusMix: [...statusMix.entries()]
        .map(([status, v]) => ({ status, count: v.count, amountCents: v.amountCents }))
        .sort((a, b) => b.count - a.count),
      recent: orders.slice(0, 8).map((o) => ({
        id: o.id,
        code: o.code,
        status: o.status,
        amountCents: o.amountCents,
        sellerPayoutCents: o.sellerPayoutCents,
        createdAt: o.createdAt,
        buyer: o.buyer,
        listing: { id: o.listing.id, title: o.listing.title, coverUrl: o.listing.coverUrl },
      })),
    };
  }
}
