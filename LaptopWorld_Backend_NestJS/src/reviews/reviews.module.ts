import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { Review } from './entities/review.entity';
import { OrdersModule } from '../orders/orders.module';
import { ProductsModule } from '../products/products.module';
import { ReviewModerationService } from './review-moderation.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { BullModule } from '@nestjs/bullmq';
import { ReviewModerationWorker } from './review-moderation.worker';

@Module({
  imports: [
    TypeOrmModule.forFeature([Review]),
    OrdersModule,
    ProductsModule,
    NotificationsModule,
    BullModule.registerQueue({
      name: 'review-moderation',
    }),
  ],
  providers: [ReviewsService, ReviewModerationService, ReviewModerationWorker],
  controllers: [ReviewsController],
  exports: [ReviewsService],
})
export class ReviewsModule {}
