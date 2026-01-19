import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration';
import { ConfigurationsModule } from './config/config.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MailModule } from './mail/mail.module';
import { AddressesModule } from './addresses/addresses.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { ReviewsModule } from './reviews/reviews.module';
import { PaymentsModule } from './payments/payments.module';
import { PaymentMethodsModule } from './payment-methods/payment-methods.module';
import { StatisticsModule } from './statistics/statistics.module';
import { BrandsModule } from './brands/brands.module';
import { WishlistModule } from './wishlist/wishlist.module';
import { FlashSalesModule } from './flash-sales/flash-sales.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SettingsModule } from './settings/settings.module';
import { UploadModule } from './upload/upload.module';
import { SerialsModule } from './serials/serials.module';
import { WarehousesModule } from './warehouses/warehouses.module';
import { InvoicesModule } from './invoices/invoices.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bullmq';
import { WarrantyDemoModule } from './common/services/warranty-demo.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    ConfigurationsModule,
    WarrantyDemoModule,
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('database.host'),
        port: configService.get<number>('database.port', 3306),
        username: configService.get<string>('database.username'),
        password: configService.get<string>('database.password'),
        database: configService.get<string>('database.name'),
        timezone: configService.get<string>('database.timezone', '+07:00'),
        extra: {
          connectionLimit: 10,
        },
        autoLoadEntities: true,
        synchronize: false,
        logging: configService.get<string>('nodeEnv') === 'development',
      }),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get<string>('redis.host', 'localhost'),
          port: configService.get<number>('redis.port', 6379),
        },
      }),
    }),
    AuthModule,
    UsersModule,
    MailModule,
    AddressesModule,
    CategoriesModule,
    ProductsModule,
    CartModule,
    OrdersModule,
    ReviewsModule,
    PaymentsModule,
    PaymentMethodsModule,
    StatisticsModule,
    BrandsModule,
    WishlistModule,
    FlashSalesModule,
    ScheduleModule.forRoot(),
    NotificationsModule,
    SettingsModule,
    UploadModule,
    SerialsModule,
    WarehousesModule,
    InvoicesModule,
  ],
  providers: [JwtAuthGuard, RolesGuard],
})
export class AppModule { }