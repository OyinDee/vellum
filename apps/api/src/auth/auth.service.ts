import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto, UpdateProfileDto } from './auth.dto';

const AVATAR_COLORS = ['#4F46E5', '#0F766E', '#B45309', '#BE123C', '#6D28D9', '#0369A1', '#15803D'];

export function publicUser(u: {
  id: string;
  name: string;
  handle: string;
  email: string;
  avatarColor: string;
  bio: string | null;
  role: string;
  balanceCents: number;
  createdAt: Date;
}) {
  return {
    id: u.id,
    name: u.name,
    handle: u.handle,
    email: u.email,
    avatarColor: u.avatarColor,
    bio: u.bio,
    role: u.role,
    balanceCents: u.balanceCents,
    createdAt: u.createdAt,
  };
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  private sign(user: { id: string; handle: string }) {
    return jwt.sign({ sub: user.id, handle: user.handle }, process.env.JWT_SECRET as string, {
      expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'],
    });
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const handle = dto.handle.trim().toLowerCase();

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { handle }] },
    });
    if (existing) {
      throw new ConflictException(
        existing.email === email ? 'That email is already registered.' : 'That handle is taken.',
      );
    }

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        handle,
        email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        role: dto.role || 'BOTH',
        avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
        bio: 'New to Vellum.',
        // Sandbox wallet: every new account starts with demo credit.
        balanceCents: 500_000,
      },
    });

    await this.prisma.notification.create({
      data: {
        userId: user.id,
        kind: 'SYSTEM',
        title: 'Welcome to Vellum',
        body: 'Your sandbox wallet is loaded with $5,000.00 of demo credit. Every purchase is protected by escrow.',
      },
    });

    await this.prisma.walletEntry.create({
      data: {
        userId: user.id,
        kind: 'TOPUP',
        amountCents: 500_000,
        memo: 'Sandbox starting balance',
      },
    });

    return { token: this.sign(user), user: publicUser(user) };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    return { token: this.sign(user), user: publicUser(user) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return publicUser(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio.trim() } : {}),
        ...(dto.avatarColor ? { avatarColor: dto.avatarColor } : {}),
      },
    });
    return publicUser(user);
  }

  async stats(userId: string) {
    const heldStatuses = ['FUNDS_HELD', 'DELIVERED', 'DISPUTED'] as const;
    const [sales, purchases, heldAsBuyer, heldAsSeller, released, wallet] = await this.prisma.$transaction([
      this.prisma.order.count({ where: { sellerId: userId, status: { in: ['DELIVERED', 'RELEASED'] } } }),
      this.prisma.order.count({ where: { buyerId: userId } }),
      this.prisma.order.aggregate({
        where: { buyerId: userId, status: { in: [...heldStatuses] } },
        _sum: { amountCents: true },
      }),
      this.prisma.order.aggregate({
        where: { sellerId: userId, status: { in: [...heldStatuses] } },
        _sum: { sellerPayoutCents: true },
      }),
      this.prisma.order.aggregate({
        where: { sellerId: userId, status: 'RELEASED' },
        _sum: { sellerPayoutCents: true },
      }),
      this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { balanceCents: true } }),
    ]);

    return {
      sales,
      purchases,
      // Money the user is currently waiting on, whether they are the buyer
      // (their own cash is held) or the seller (a payout is pending).
      inEscrowCents: (heldAsBuyer._sum.amountCents ?? 0) + (heldAsSeller._sum.sellerPayoutCents ?? 0),
      earnedCents: released._sum.sellerPayoutCents ?? 0,
      walletCents: wallet.balanceCents,
    };
  }
}
