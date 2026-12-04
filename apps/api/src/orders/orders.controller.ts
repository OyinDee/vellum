import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, RequestUser } from '../common/current-user.decorator';
import { CreateOrderDto, DisputeDto, ResolveDisputeDto, TopUpDto } from './orders.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: RequestUser, @Query('role') role?: string) {
    return this.orders.listForUser(user.id, role);
  }

  @Get(':id')
  get(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.get(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, dto);
  }

  @Post(':id/pay')
  pay(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.pay(user.id, id);
  }

  @Post(':id/deliver')
  deliver(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.deliver(user.id, id);
  }

  @Post(':id/release')
  release(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.release(user.id, id);
  }

  @Post(':id/refund')
  refund(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.refund(user.id, id);
  }

  @Post(':id/dispute')
  dispute(@CurrentUser() user: RequestUser, @Param('id') id: string, @Body() dto: DisputeDto) {
    return this.orders.openDispute(user.id, id, dto?.note);
  }

  @Post(':id/resolve')
  resolve(@CurrentUser() user: RequestUser, @Param('id') id: string, @Body() dto: ResolveDisputeDto) {
    return this.orders.resolve(user.id, id, dto);
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.orders.cancel(user.id, id);
  }

  @Get(':id/download')
  async download(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const order = await this.orders.download(user.id, id);
    const certificate = [
      'VELLUM — LICENSE CERTIFICATE',
      '=============================',
      '',
      `Order:      ${order.code}`,
      `Work:       ${order.listing.title}`,
      `License:    ${order.license}`,
      `Price:      $${(order.amountCents / 100).toFixed(2)}`,
      `Buyer:      ${order.buyer.name} (@${order.buyer.handle})`,
      `Creator:    ${order.seller.name} (@${order.seller.handle})`,
      `Issued:     ${new Date(order.createdAt).toISOString()}`,
      `Status:     ${order.status}`,
      '',
      'This certificate proves licensed access to the work above.',
      'The seller retains authorship; the buyer holds the rights granted',
      'by the license. Redistribution outside the license is not permitted.',
      '',
      `Deliverable: ${order.listing.fileLabel}`,
      '',
      'Verified by Vellum escrow.',
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${order.code}-license.txt"`,
    );
    res.send(certificate);
  }
}

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  wallet(@CurrentUser() user: RequestUser) {
    return this.orders.wallet(user.id);
  }

  @Post('topup')
  topUp(@CurrentUser() user: RequestUser, @Body() dto: TopUpDto) {
    return this.orders.topUp(user.id, dto.amountCents);
  }
}
