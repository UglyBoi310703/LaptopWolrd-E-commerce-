import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { OrdersService } from '../orders/orders.service';
import { ProductsService } from '../products/products.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { UserRole } from '../common/enums/user-role.enum';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { ReviewModerationService } from './review-moderation.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { DeleteReviewDto } from './dto/delete-review.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,

    private readonly ordersService: OrdersService,
    private readonly productsService: ProductsService,
    private readonly reviewModerationService: ReviewModerationService,
    private readonly notificationsService: NotificationsService,

    // Thêm queue để đẩy job moderation nền
    @InjectQueue('review-moderation')
    private readonly moderationQueue: Queue,
  ) {}

  // ================================
  // TẠO REVIEW - KIỂM DUYỆT PIPELINE
  // ================================
  async create(userId: number, dto: CreateReviewDto) {
    // Đảm bảo 1 user chỉ có 1 review cho 1 sản phẩm trong 1 order (1 cơ hội đánh giá)
    const existingReview = await this.reviewRepository.findOne({
      where: {
        user_id: userId,
        product_id: dto.product_id,
        order_id: dto.order_id,
      },
    });
    if (existingReview) {
      throw new ForbiddenException(
        'Bạn đã tạo đánh giá cho sản phẩm này trong đơn hàng này. Vui lòng chỉnh sửa đánh giá hiện có.',
      );
    }

    // Kiểm tra order thuộc về user và chứa sản phẩm
    const orders = await this.ordersService.findByUser(userId);
    const targetOrder = orders.data.items.find((o) => o.order_id === dto.order_id);
    if (!targetOrder) {
      throw new ForbiddenException('Đơn hàng không thuộc về bạn');
    }

    const hasItemInOrder = targetOrder.items?.some(
      (item) => item.product?.product_id === dto.product_id,
    );
    if (!hasItemInOrder) {
      throw new ForbiddenException(
        'Sản phẩm không thuộc đơn hàng này, không thể đánh giá',
      );
    }

    // Kiểm tra sản phẩm tồn tại
    await this.productsService.findOne(dto.product_id);

    // BƯỚC 1: Rule-based filter (chạy đồng bộ, nhanh)
    const ruleBasedCheck = await this.reviewModerationService.moderateFast(
      dto.comment,
    );

    // Nếu bị flag ngay từ rule-based → ẩn review và đánh dấu
    const isFlagged = ruleBasedCheck.flagged;
    const isVisible = !isFlagged; // Chỉ hiển thị nếu không bị flag

    // Tạo review với trạng thái ban đầu
    const review = this.reviewRepository.create({
      user_id: userId,
      product_id: dto.product_id,
      order_id: dto.order_id,
      rating: dto.rating,
      comment: dto.comment,
      is_visible: isVisible,
      flagged: isFlagged,
      flag_reason: ruleBasedCheck.flagReason || null,
      flagged_at: isFlagged ? new Date() : null,
      approved_manually: false,
    });

    const savedReview = await this.reviewRepository.save(review);

    // Đẩy job kiểm duyệt đầy đủ nền (OpenAI + GPT context check)
    // Nếu đã bị flag từ rule-based, vẫn chạy để có thêm thông tin
    await this.moderationQueue.add(
      'moderate-review',
      {
        reviewId: savedReview.review_id,
        content: dto.comment,
        skipRuleBased: true, // Đã check rồi
      },
      {
        attempts: 3, // Retry 3 lần nếu fail
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    );

    // Nếu bị flag, gửi thông báo cho user và admin
    if (isFlagged) {
      await this.notificationsService.create(
        userId,
        'Đánh giá của bạn đã bị ẩn tạm thời',
        `Nội dung đánh giá chứa từ ngữ không phù hợp: ${ruleBasedCheck.flagReason || 'Không xác định'}`,
        NotificationType.REVIEW,
        savedReview.review_id,
      );

      // Gửi thông báo cho admin
      try {
        const product = await this.productsService.findOne(dto.product_id);
        await this.notificationsService.createReviewFlaggedNotificationForAdmins(
          savedReview.review_id,
          dto.product_id,
          product.product_name,
          ruleBasedCheck.flagReason || undefined,
        );
      } catch (error) {
        // Log lỗi nhưng không throw để không ảnh hưởng đến flow chính
        console.error('Error sending notification to admin:', error);
      }
    }

    return savedReview;
  }

  // ================================
  // LẤY REVIEW THEO SẢN PHẨM (CÔNG KHAI)
  // ================================
  async findByProduct(
    productId: number,
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 10 } = pagination;

    const [items, total] = await this.reviewRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.user', 'user')
      .where('review.product_id = :productId', { productId })
      .andWhere('review.is_visible = :visible', { visible: true })
      .orderBy('review.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ================================
  // LẤY REVIEW CỦA CHÍNH USER
  // ================================
  async findByUser(
    userId: number,
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 10 } = pagination;

    const [items, total] = await this.reviewRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.product', 'product')
      .where('review.user_id = :userId', { userId })
      .orderBy('review.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ================================
  // LẤY REVIEW THEO ĐƠN HÀNG
  // ================================
  async findByOrder(
    orderId: number,
    userId: number,
    role: UserRole,
    pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const { page = 1, limit = 10 } = pagination;

    // Nếu không phải admin, chỉ cho lấy review của chính đơn hàng thuộc user
    if (role !== UserRole.ADMIN) {
      const orders = await this.ordersService.findByUser(userId);
      const hasOrder = orders.data.items.some((o) => o.order_id === orderId);
      if (!hasOrder) {
        throw new ForbiddenException('Đơn hàng không thuộc về bạn');
      }
    }

    const qb = this.reviewRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.product', 'product')
      .leftJoinAndSelect('review.user', 'user')
      .where('review.order_id = :orderId', { orderId })
      .orderBy('review.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (role !== UserRole.ADMIN) {
      qb.andWhere('review.user_id = :userId', { userId });
    }

    const [items, total] = await qb.getManyAndCount();

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ================================
  // ADMIN: LẤY DANH SÁCH FLAGGED
  // ================================
  async findFlagged(pagination: PaginationQueryDto = new PaginationQueryDto()) {
    const { page = 1, limit = 20 } = pagination;

    const [items, total] = await this.reviewRepository
      .createQueryBuilder('review')
      .leftJoinAndSelect('review.user', 'user')
      .leftJoinAndSelect('review.product', 'product')
      .where('review.flagged = :flagged', { flagged: true })
      .andWhere('review.is_visible = :visible', { visible: false })
      .orderBy('review.flagged_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ================================
  // CẬP NHẬT REVIEW (USER HOẶC ADMIN)
  // ================================
  async update(
    userId: number,
    reviewId: number,
    dto: UpdateReviewDto,
    role?: UserRole,
  ) {
    const review = await this.reviewRepository.findOne({
      where: { review_id: reviewId },
      relations: ['user'],
    });

    if (!review) throw new NotFoundException('Đánh giá không tồn tại');
    if (role !== UserRole.ADMIN && review.user_id !== userId) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa');
    }

    // Nếu review đã bị admin gỡ/từ chối (soft delete) thì không cho sửa
    if (review.deleted_at || review.deleted_by || review.deleted_reason) {
      throw new ForbiddenException(
        'Đánh giá đã bị admin gỡ/từ chối, không thể chỉnh sửa. Vui lòng liên hệ hỗ trợ.',
      );
    }

    // Không cho phép đổi product/order trong update
    const { product_id: _ignoredProduct, order_id: _ignoredOrder, ...restDto } =
      dto;
    Object.assign(review, restDto);

    // Nếu user chỉnh sửa → reset trạng thái flagged và đẩy lại job kiểm duyệt
    if (role !== UserRole.ADMIN) {
      // BƯỚC 1: Rule-based filter (chạy đồng bộ)
      const ruleBasedCheck = await this.reviewModerationService.moderateFast(
        review.comment,
      );

      const isFlagged = ruleBasedCheck.flagged;
      review.is_visible = !isFlagged;
      review.flagged = isFlagged;
      review.flag_reason = ruleBasedCheck.flagReason || null;
      review.flagged_at = isFlagged ? new Date() : null;
      review.approved_manually = false;

      // Đẩy job kiểm duyệt đầy đủ nền
      await this.moderationQueue.add(
        'moderate-review',
        {
          reviewId: review.review_id,
          content: review.comment,
          skipRuleBased: true, // Đã check rồi
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );

      // Nếu bị flag, gửi thông báo cho user và admin
      if (isFlagged && review.user_id) {
        await this.notificationsService.create(
          review.user_id,
          'Đánh giá của bạn đã bị ẩn tạm thời',
          `Nội dung đánh giá chứa từ ngữ không phù hợp: ${ruleBasedCheck.flagReason || 'Không xác định'}`,
          NotificationType.REVIEW,
          review.review_id,
        );

        // Gửi thông báo cho admin
        try {
          const product = await this.productsService.findOne(review.product_id);
          await this.notificationsService.createReviewFlaggedNotificationForAdmins(
            review.review_id,
            review.product_id,
            product.product_name,
            ruleBasedCheck.flagReason || undefined,
          );
        } catch (error) {
          // Log lỗi nhưng không throw để không ảnh hưởng đến flow chính
          console.error('Error sending notification to admin:', error);
        }
      }
    }

    return this.reviewRepository.save(review);
  }

  // ================================
  // ADMIN: APPROVE MANUALLY (OVERRIDE FLAGGED)
  // ================================
  async approveManually(reviewId: number, adminId: number) {
    const result = await this.reviewRepository.update(reviewId, {
      is_visible: true,
      approved_manually: true,
      approved_by: adminId,
    });

    if (result.affected === 0) {
      throw new NotFoundException('Đánh giá không tồn tại');
    }

    return { success: true, message: 'Đã duyệt thủ công thành công' };
  }

  // ================================
  // ADMIN: XÓA REVIEW + GỬI THÔNG BÁO
  // ================================
  async adminRemove(reviewId: number, dto: DeleteReviewDto, adminId: number) {
    const review = await this.reviewRepository.findOne({
      where: { review_id: reviewId },
      relations: ['user'],
    });

    if (!review) throw new NotFoundException('Đánh giá không tồn tại');

    // Cập nhật thông tin xóa (soft delete kiểu lưu lịch sử)
    review.is_visible = false;
    review.deleted_by = adminId;
    review.deleted_reason = dto.reason;
    review.deleted_at = new Date();

    // Giữ bản ghi để khóa cơ hội đánh giá (không cho tạo mới)
    await this.reviewRepository.save(review);

    // Gửi thông báo cho khách hàng
    if (review.user?.user_id) {
      await this.notificationsService.create(
        review.user.user_id,
        'Đánh giá của bạn đã bị gỡ',
        `Lý do: ${dto.reason}`,
        NotificationType.REVIEW,
        review.review_id,
      );
    }

    return { success: true };
  }
}