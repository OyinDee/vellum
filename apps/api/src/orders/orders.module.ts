import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SandboxEscrowProvider } from '../payments/sandbox-escrow.provider';
import { OrdersController, WalletController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [OrdersController, WalletController],
  providers: [
    OrdersService,
    SandboxEscrowProvider,
    {
      // Swap this binding for StripeEscrowProvider or PaystackEscrowProvider.
      provide: 'ESCROW_PROVIDER',
      useExisting: SandboxEscrowProvider,
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
