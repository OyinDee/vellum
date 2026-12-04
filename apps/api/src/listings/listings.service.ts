import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateListingDto,
  CreateReviewDto,
  QueryListingsDto,
  UpdateListingDto,
} from './listings.dto';

const SELLER_SELECT = {
  id: true,
  name: true,
  handle: true,
  avatarColor: true,
} as const;

const LISTING_INCLUDE = {
  seller: { select: SELLER_SELECT },
} as const;

export function serializeListing<T extends { tags: string; createdAt: Date }>(l: T) {
  let tags: string[] = [];
  try {
    tags = JSON.parse(l.tags || '[]');
  } catch {
    tags = [];
  }
  return { ...l, tags, createdAt: l.createdAt };
}

function slugify(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'work'}-${Math.random().toString(36).slice(2, 6)}`;
}

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  private orderBy(sort?: string): Prisma.ListingOrderByWithRelationInput {
    switch (sort) {
      case 'newest':
        return { createdAt: 'desc' };
      case 'price_asc':
        return { priceCents: 'asc' };
      case 'price_desc':
        return { priceCents: 'desc' };
      case 'rating':
        return { ratingAvg: 'desc' };
      default:
        return { salesCount: 'desc' };
    }
  }

  async list(query: QueryListingsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;

    const where: Prisma.ListingWhereInput = {};
    if (query.kind && query.kind !== 'all') where.kind = query.kind;
    if (query.seller) where.seller = { handle: query.seller };
    if (query.q) {
      const q = query.q.trim();
      where.OR = [
        { title: { contains: q } },
        { summary: { contains: q } },
        { description: { contains: q } },
        { tags: { contains: q } },
        { seller: { name: { contains: q } } },
      ];
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.listing.count({ where }),
      this.prisma.listing.findMany({
        where,
        orderBy: this.orderBy(query.sort),
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: LISTING_INCLUDE,
      }),
    ]);

    return { items: items.map(serializeListing), total, page, pageSize };
  }

  async featured() {
    const items = await this.prisma.listing.findMany({
      where: { featured: true },
      orderBy: { salesCount: 'desc' },
      take: 6,
      include: LISTING_INCLUDE,
    });
    return items.map(serializeListing);
  }

  async bySlug(slug: string) {
    const listing = await this.prisma.listing.findUnique({
      where: { slug },
      include: {
        ...LISTING_INCLUDE,
        seller: {
          select: {
            ...SELLER_SELECT,
            bio: true,
            createdAt: true,
            _count: { select: { listings: true } },
          },
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 6,
          include: { author: { select: SELLER_SELECT } },
        },
      },
    });
    if (!listing) throw new NotFoundException('That listing does not exist.');
    return serializeListing(listing);
  }

  async mine(sellerId: string) {
    const items = await this.prisma.listing.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
      include: LISTING_INCLUDE,
    });
    return items.map(serializeListing);
  }

  async create(sellerId: string, dto: CreateListingDto) {
    const listing = await this.prisma.listing.create({
      data: {
        title: dto.title.trim(),
        slug: slugify(dto.title),
        summary: dto.summary.trim(),
        description: dto.description.trim(),
        kind: dto.kind,
        priceCents: dto.priceCents,
        coverUrl: dto.coverUrl?.trim() || `/covers/${Math.ceil(Math.random() * 12)}.svg`,
        tags: JSON.stringify(dto.tags ?? []),
        license: dto.license || 'COMMERCIAL',
        fileLabel: dto.fileLabel?.trim() || 'deliverable.zip',
        featured: dto.featured ?? false,
        sellerId,
      },
      include: LISTING_INCLUDE,
    });
    return serializeListing(listing);
  }

  async update(userId: string, id: string, dto: UpdateListingDto) {
    const existing = await this.prisma.listing.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('That listing does not exist.');
    if (existing.sellerId !== userId) throw new ForbiddenException('This listing is not yours.');

    const listing = await this.prisma.listing.update({
      where: { id },
      data: {
        ...(dto.title ? { title: dto.title.trim() } : {}),
        ...(dto.summary ? { summary: dto.summary.trim() } : {}),
        ...(dto.description ? { description: dto.description.trim() } : {}),
        ...(dto.priceCents ? { priceCents: dto.priceCents } : {}),
        ...(dto.tags ? { tags: JSON.stringify(dto.tags) } : {}),
      },
      include: LISTING_INCLUDE,
    });
    return serializeListing(listing);
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.listing.findUnique({
      where: { id },
      include: { _count: { select: { orders: true } } },
    });
    if (!existing) throw new NotFoundException('That listing does not exist.');
    if (existing.sellerId !== userId) throw new ForbiddenException('This listing is not yours.');
    if (existing._count.orders > 0) {
      throw new ForbiddenException('Listings with orders cannot be deleted. Unpublish it instead.');
    }
    await this.prisma.listing.delete({ where: { id } });
    return { ok: true };
  }

  async profile(handle: string) {
    const user = await this.prisma.user.findUnique({
      where: { handle: handle.toLowerCase() },
      select: {
        id: true,
        name: true,
        handle: true,
        avatarColor: true,
        bio: true,
        createdAt: true,
        listings: { orderBy: { salesCount: 'desc' }, include: LISTING_INCLUDE },
      },
    });
    if (!user) throw new NotFoundException('No creator with that handle.');
    const ratings = await this.prisma.listing.aggregate({
      where: { sellerId: user.id },
      _avg: { ratingAvg: true },
      _sum: { salesCount: true, ratingCount: true },
    });
    return {
      ...user,
      listings: user.listings.map(serializeListing),
      stats: {
        works: user.listings.length,
        sales: ratings._sum.salesCount ?? 0,
        rating: Number((ratings._avg.ratingAvg ?? 0).toFixed(2)),
        reviews: ratings._sum.ratingCount ?? 0,
      },
    };
  }

  async topSellers() {
    const sellers = await this.prisma.user.findMany({
      take: 5,
      select: {
        id: true,
        name: true,
        handle: true,
        avatarColor: true,
        bio: true,
        _count: { select: { listings: true } },
        listings: { select: { salesCount: true, ratingAvg: true } },
      },
    });
    return sellers
      .map((s) => ({
        id: s.id,
        name: s.name,
        handle: s.handle,
        avatarColor: s.avatarColor,
        bio: s.bio,
        works: s._count.listings,
        sales: s.listings.reduce((sum, l) => sum + l.salesCount, 0),
        rating: Number(
          (
            s.listings.reduce((sum, l) => sum + l.ratingAvg, 0) /
            Math.max(1, s.listings.filter((l) => l.ratingAvg > 0).length)
          ).toFixed(2),
        ),
      }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
  }

  async createReview(userId: string, dto: CreateReviewDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { review: true },
    });
    if (!order) throw new NotFoundException('That order does not exist.');
    if (order.buyerId !== userId) throw new ForbiddenException('Only the buyer can review this order.');
    if (order.status !== 'RELEASED' && order.status !== 'DELIVERED') {
      throw new ForbiddenException('You can review once the work has been delivered.');
    }
    if (order.review) throw new ForbiddenException('This order already has a review.');

    const review = await this.prisma.review.create({
      data: {
        orderId: order.id,
        listingId: order.listingId,
        authorId: userId,
        rating: dto.rating,
        body: dto.body.trim(),
      },
      include: { author: { select: SELLER_SELECT } },
    });

    const agg = await this.prisma.review.aggregate({
      where: { listingId: order.listingId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await this.prisma.listing.update({
      where: { id: order.listingId },
      data: {
        ratingAvg: Number((agg._avg.rating ?? 0).toFixed(2)),
        ratingCount: agg._count._all,
      },
    });

    return review;
  }

  async reviewsFor(slug: string) {
    const listing = await this.prisma.listing.findUnique({ where: { slug }, select: { id: true } });
    if (!listing) throw new NotFoundException('That listing does not exist.');
    const reviews = await this.prisma.review.findMany({
      where: { listingId: listing.id },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: SELLER_SELECT } },
    });
    return reviews;
  }
}
