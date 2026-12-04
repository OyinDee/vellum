import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  handle: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Sign in to continue.');
    }
    const token = header.slice('Bearer '.length).trim();
    let payload: JwtPayload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload;
    } catch {
      throw new UnauthorizedException('Your session expired. Sign in again.');
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('Account not found.');
    req.user = {
      id: user.id,
      name: user.name,
      handle: user.handle,
      email: user.email,
      role: user.role,
    };
    return true;
  }
}
