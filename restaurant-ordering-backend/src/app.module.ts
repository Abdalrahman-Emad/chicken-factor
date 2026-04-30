import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './email/email.module';
import { MenuModule } from './menu/menu.module';
import { CartModule } from './cart/cart.module';
import { AddressModule } from './addresses/address.module';
import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule,
    AuthModule,
    EmailModule,
    MenuModule,
    CartModule,
    AddressModule,
    OrdersModule,
  ],
})
export class AppModule {}