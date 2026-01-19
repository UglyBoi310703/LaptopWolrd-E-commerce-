// src/reviews/review-moderation.worker.ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { ReviewModerationService } from './review-moderation.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { Logger } from '@nestjs/common';
import { ProductsService } from '../products/products.service';

@Processor('review-moderation') // Processor cho queue
export class ReviewModerationWorker extends WorkerHost {
  private readonly logger = new Logger(ReviewModerationWorker.name);

  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,

    private readonly reviewModerationService: ReviewModerationService,
    private readonly notificationsService: NotificationsService,
    private readonly productsService: ProductsService,
  ) {
    super();
  }

  // Xử lý job moderation với pipeline đầy đủ
  async process(
    job: Job<{
      reviewId: number;
      content: string;
      skipRuleBased?: boolean; // Đã check rule-based rồi
    }>,
  ) {
    const { reviewId, content, skipRuleBased = false } = job.data;

    try {
      // Lấy review hiện tại với product relation
      const review = await this.reviewRepository.findOne({
        where: { review_id: reviewId },
        relations: ['user', 'product'],
      });

      if (!review) {
        this.logger.warn(`Review ${reviewId} not found`);
        return;
      }

      // Nếu đã bị flag từ rule-based, chỉ chạy OpenAI + GPT để có thêm thông tin
      // Nếu chưa bị flag, chạy full pipeline
      const moderationResult = skipRuleBased
        ? await this.reviewModerationService.moderateFullPipeline(content, {
            skipGPTContext: false, // Chạy đầy đủ trong background
          })
        : await this.reviewModerationService.moderateFullPipeline(content, {
            skipGPTContext: false,
          });

      // Nếu bị flag từ bất kỳ bước nào
      if (moderationResult.flagged) {
        // Cập nhật review: ẩn và đánh dấu
        await this.reviewRepository.update(reviewId, {
          is_visible: false,
          flagged: true,
          flag_reason: moderationResult.flagReason || 'Nội dung không phù hợp',
          flagged_at: new Date(),
        });

        // Gửi thông báo cho user (chỉ gửi nếu chưa gửi từ rule-based)
        if (!skipRuleBased || review.flagged === false) {
          if (review?.user_id) {
            await this.notificationsService.create(
              review.user_id,
              'Đánh giá của bạn đã bị ẩn tạm thời',
              `Nội dung đánh giá bị gắn cờ: ${moderationResult.flagReason || 'Không xác định'}`,
              NotificationType.REVIEW,
              review.review_id,
            );
          }
        }

        // Gửi thông báo cho admin khi review bị flag
        try {
          let productName: string | undefined;
          if (review.product?.product_name) {
            productName = review.product.product_name;
          } else {
            // Fallback: lấy product từ service nếu relation không có
            try {
              const product = await this.productsService.findOne(review.product_id);
              productName = product.product_name;
            } catch (error) {
              this.logger.warn(
                `Could not load product ${review.product_id} for notification: ${error.message}`,
              );
            }
          }
          await this.notificationsService.createReviewFlaggedNotificationForAdmins(
            review.review_id,
            review.product_id,
            productName,
            moderationResult.flagReason || undefined,
          );
        } catch (error) {
          // Log lỗi nhưng không throw để không ảnh hưởng đến flow chính
          this.logger.error(
            `Error sending notification to admin for review ${reviewId}: ${error.message}`,
          );
        }

        this.logger.log(
          `Review ${reviewId} flagged by ${moderationResult.step}: ${moderationResult.flagReason}`,
        );
      } else {
        // Nếu không bị flag từ background check, nhưng đã bị flag từ rule-based
        // thì giữ nguyên trạng thái (không tự động approve)
        // Chỉ log để theo dõi
        this.logger.log(
          `Review ${reviewId} passed full moderation pipeline`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Error processing moderation for review ${reviewId}`,
        error as Error,
      );
      throw error; // Re-throw để BullMQ retry
    }
  }
}