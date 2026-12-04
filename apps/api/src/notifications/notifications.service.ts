import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Notifications are written to the database and pushed to the standalone
 * realtime service (services/realtime). The push is best-effort: the API never
 * fails a purchase because a websocket server is down.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('Notifications');

  constructor(private readonly prisma: PrismaService) {}

  async push(userId: string, title: string, body: string, orderId?: string) {
    const notification = await this.prisma.notification.create({
      data: { userId, title, body, orderId, kind: orderId ? 'ORDER' : 'SYSTEM' },
    });
    void this.broadcast(userId, notification);
    return notification;
  }

  private async broadcast(userId: string, notification: unknown) {
    const base = process.env.REALTIME_URL || 'http://localhost:4100';
    try {
      await fetch(`${base}/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Publish-Secret': process.env.PUBLISH_SECRET || (process.env.JWT_SECRET as string),
        },
        body: JSON.stringify({ userId, notification }),
        signal: AbortSignal.timeout(1200),
      });
    } catch {
      this.logger.debug('Realtime service offline; notification stored only.');
    }
  }

  list(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
    return { ok: true };
  }
}
