import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModuleRef } from '@nestjs/core';
import { Notification, NotificationType } from './entities/notification.entity';
import { NotificationsGateway } from './notifications.gateway';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { OrderStatus } from '../common/enums/order-status.enum';

@Injectable()
export class NotificationsService implements OnModuleInit {
    private readonly logger = new Logger(NotificationsService.name);
    private notificationsGateway: NotificationsGateway;

    constructor(
        @InjectRepository(Notification)
        private readonly notificationRepository: Repository<Notification>,
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly moduleRef: ModuleRef,
    ) {}

    /**
     * Khởi tạo gateway sau khi module được load
     * Cách này giải quyết circular dependency
     */
    onModuleInit() {
        this.notificationsGateway = this.moduleRef.get(NotificationsGateway, { strict: false });
    }

    /**
     * Tạo thông báo mới
     */
    async create(
        userId: number,
        title: string,
        message: string,
        type: NotificationType = NotificationType.SYSTEM,
        referenceId?: number,
        linkUrl?: string,
    ): Promise<Notification> {
        try {
            const notification = this.notificationRepository.create({
                user_id: userId,
                title,
                message,
                type,
                reference_id: referenceId,
                link_url: linkUrl,
            });

            const savedNotification = await this.notificationRepository.save(notification);

            this.logger.log(
                `✅ Created notification ${savedNotification.notification_id} for user ${userId}`,
            );

            // Gửi thông báo real-time cho user nếu đang online
            this.sendRealTimeNotification(userId, savedNotification);

            return savedNotification;
        } catch (error) {
            this.logger.error(
                `❌ Error creating notification for user ${userId}: ${error.message}`,
                error.stack,
            );
            throw error;
        }
    }

    /**
     * Gửi thông báo real-time (non-blocking)
     */
    private async sendRealTimeNotification(userId: number, notification: Notification) {
        try {
            if (!this.notificationsGateway) {
                this.logger.warn('Gateway not initialized, skipping real-time notification');
                return;
            }

            const notificationData = {
                notification_id: notification.notification_id,
                title: notification.title,
                message: notification.message,
                type: notification.type,
                reference_id: notification.reference_id,
                link_url: notification.link_url,
                is_read: notification.is_read,
                created_at: notification.created_at,
            };

            // Gửi thông báo
            const sent = await this.notificationsGateway.sendNotificationToUser(
                userId,
                notificationData,
            );

            if (sent) {
                // Cập nhật số lượng thông báo chưa đọc
                await this.notificationsGateway.updateUnreadCount(userId);
            }
        } catch (error) {
            // Log lỗi nhưng không throw để không ảnh hưởng đến flow chính
            this.logger.error(
                `❌ Error sending real-time notification to user ${userId}: ${error.message}`,
            );
        }
    }

    /**
     * Lấy danh sách thông báo của user với phân trang
     */
    async getNotifications(
        userId: number,
        page: number = 1,
        limit: number = 20,
        isRead?: boolean,
    ): Promise<{ data: Notification[]; total: number; page: number; totalPages: number }> {
        try {
            // Validate và normalize page và limit
            const normalizedPage = Math.max(1, Math.floor(page || 1));
            const normalizedLimit = Math.max(1, Math.min(100, Math.floor(limit || 20))); // Max 100 items per page

            const where: any = { user_id: userId };
            if (isRead !== undefined) {
                where.is_read = isRead;
            }

            const [data, total] = await this.notificationRepository.findAndCount({
                where,
                skip: (normalizedPage - 1) * normalizedLimit,
                take: normalizedLimit,
                order: { created_at: 'DESC' },
            });

            const totalPages = Math.ceil(total / normalizedLimit);

            this.logger.debug(
                `📋 Retrieved ${data.length}/${total} notifications for user ${userId} (page ${normalizedPage}/${totalPages})`,
            );

            return {
                data,
                total,
                page: normalizedPage,
                totalPages,
            };
        } catch (error) {
            this.logger.error(
                `❌ Error getting notifications for user ${userId}: ${error.message}`,
                error.stack,
            );
            throw error;
        }
    }

    /**
     * Đánh dấu thông báo đã đọc
     */
    async markAsRead(notificationId: number, userId: number): Promise<boolean> {
        try {
            const result = await this.notificationRepository.update(
                { notification_id: notificationId, user_id: userId },
                { is_read: true, read_at: new Date() },
            );

            if (result.affected && result.affected > 0) {
                this.logger.debug(
                    `✓ Marked notification ${notificationId} as read for user ${userId}`,
                );

                // Cập nhật số lượng thông báo chưa đọc real-time
                this.updateUnreadCountRealtime(userId);

                return true;
            }

            return false;
        } catch (error) {
            this.logger.error(
                `❌ Error marking notification ${notificationId} as read: ${error.message}`,
            );
            throw error;
        }
    }

    /**
     * Đánh dấu tất cả thông báo đã đọc
     */
    async markAllAsRead(userId: number): Promise<number> {
        try {
            const result = await this.notificationRepository.update(
                { user_id: userId, is_read: false },
                { is_read: true, read_at: new Date() },
            );

            const affectedCount = result.affected || 0;

            this.logger.log(
                `✓ Marked ${affectedCount} notifications as read for user ${userId}`,
            );

            // Cập nhật số lượng thông báo chưa đọc real-time
            this.updateUnreadCountRealtime(userId);

            return affectedCount;
        } catch (error) {
            this.logger.error(
                `❌ Error marking all notifications as read for user ${userId}: ${error.message}`,
            );
            throw error;
        }
    }

    /**
     * Cập nhật unread count real-time (non-blocking)
     */
    private async updateUnreadCountRealtime(userId: number) {
        try {
            if (this.notificationsGateway) {
                await this.notificationsGateway.updateUnreadCount(userId);
            }
        } catch (error) {
            this.logger.error(
                `❌ Error updating unread count real-time for user ${userId}: ${error.message}`,
            );
        }
    }

    /**
     * Xóa thông báo
     */
    async delete(notificationId: number, userId: number): Promise<boolean> {
        try {
            const result = await this.notificationRepository.delete({
                notification_id: notificationId,
                user_id: userId,
            });

            if (result.affected && result.affected > 0) {
                this.logger.debug(
                    `🗑️ Deleted notification ${notificationId} for user ${userId}`,
                );

                // Cập nhật số lượng thông báo chưa đọc real-time
                this.updateUnreadCountRealtime(userId);

                return true;
            }

            return false;
        } catch (error) {
            this.logger.error(
                `❌ Error deleting notification ${notificationId}: ${error.message}`,
            );
            throw error;
        }
    }

    /**
     * Xóa tất cả thông báo đã đọc của user
     */
    async deleteAllRead(userId: number): Promise<number> {
        try {
            const result = await this.notificationRepository.delete({
                user_id: userId,
                is_read: true,
            });

            const deletedCount = result.affected || 0;

            this.logger.log(
                `🗑️ Deleted ${deletedCount} read notifications for user ${userId}`,
            );

            return deletedCount;
        } catch (error) {
            this.logger.error(
                `❌ Error deleting read notifications for user ${userId}: ${error.message}`,
            );
            throw error;
        }
    }

    /**
     * Lấy số lượng thông báo chưa đọc
     */
    async getUnreadCount(userId: number): Promise<number> {
        try {
            const count = await this.notificationRepository.count({
                where: { user_id: userId, is_read: false },
            });

            this.logger.debug(`📊 User ${userId} has ${count} unread notifications`);

            return count;
        } catch (error) {
            this.logger.error(
                `❌ Error getting unread count for user ${userId}: ${error.message}`,
            );
            return 0; // Return 0 instead of throwing error
        }
    }

    /**
     * Lấy một thông báo cụ thể
     */
    async getNotificationById(
        notificationId: number,
        userId: number,
    ): Promise<Notification | null> {
        try {
            const notification = await this.notificationRepository.findOne({
                where: {
                    notification_id: notificationId,
                    user_id: userId,
                },
            });

            return notification;
        } catch (error) {
            this.logger.error(
                `❌ Error getting notification ${notificationId}: ${error.message}`,
            );
            throw error;
        }
    }

    /**
     * Tạo thông báo hàng loạt cho nhiều users
     */
    async createBulk(
        userIds: number[],
        title: string,
        message: string,
        type: NotificationType = NotificationType.SYSTEM,
        referenceId?: number,
        linkUrl?: string,
    ): Promise<number> {
        try {
            const notifications = userIds.map((userId) =>
                this.notificationRepository.create({
                    user_id: userId,
                    title,
                    message,
                    type,
                    reference_id: referenceId,
                    link_url: linkUrl,
                }),
            );

            const savedNotifications = await this.notificationRepository.save(notifications);

            this.logger.log(
                `✅ Created ${savedNotifications.length} bulk notifications for ${userIds.length} users`,
            );

            // Gửi thông báo real-time cho từng user
            savedNotifications.forEach((notification) => {
                this.sendRealTimeNotification(notification.user_id, notification);
            });

            return savedNotifications.length;
        } catch (error) {
            this.logger.error(
                `❌ Error creating bulk notifications: ${error.message}`,
                error.stack,
            );
            throw error;
        }
    }

    /**
     * Xóa thông báo cũ (cleanup job)
     */
    async deleteOldNotifications(daysOld: number = 90): Promise<number> {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - daysOld);

            const result = await this.notificationRepository
                .createQueryBuilder()
                .delete()
                .from(Notification)
                .where('created_at < :cutoffDate', { cutoffDate })
                .andWhere('is_read = :isRead', { isRead: true })
                .execute();

            const deletedCount = result.affected || 0;

            this.logger.log(
                `🧹 Cleaned up ${deletedCount} notifications older than ${daysOld} days`,
            );

            return deletedCount;
        } catch (error) {
            this.logger.error(
                `❌ Error deleting old notifications: ${error.message}`,
            );
            throw error;
        }
    }

    /**
     * Lấy thống kê thông báo
     */
    async getStatistics(userId: number): Promise<{
        total: number;
        unread: number;
        read: number;
        byType: Record<NotificationType, number>;
    }> {
        try {
            const [total, unread] = await Promise.all([
                this.notificationRepository.count({ where: { user_id: userId } }),
                this.notificationRepository.count({
                    where: { user_id: userId, is_read: false },
                }),
            ]);

            const byType = await this.notificationRepository
                .createQueryBuilder('notification')
                .select('notification.type', 'type')
                .addSelect('COUNT(*)', 'count')
                .where('notification.user_id = :userId', { userId })
                .groupBy('notification.type')
                .getRawMany();

            const byTypeMap: Record<NotificationType, number> = {} as any;
            byType.forEach((item) => {
                byTypeMap[item.type as NotificationType] = parseInt(item.count, 10);
            });

            return {
                total,
                unread,
                read: total - unread,
                byType: byTypeMap,
            };
        } catch (error) {
            this.logger.error(
                `❌ Error getting statistics for user ${userId}: ${error.message}`,
            );
            throw error;
        }
    }

    /**
     * Lấy danh sách admin users
     */
    private async getAdminUsers(): Promise<number[]> {
        try {
            const admins = await this.userRepository.find({
                where: { role: UserRole.ADMIN },
                select: ['user_id'],
            });
            return admins.map((admin) => admin.user_id);
        } catch (error) {
            this.logger.error(
                `❌ Error getting admin users: ${error.message}`,
            );
            return [];
        }
    }

    /**
     * Tạo thông báo cho user về đơn hàng
     */
    async createOrderNotificationForUser(
        userId: number,
        orderId: number,
        orderCode: string,
        status: OrderStatus,
        message?: string,
    ): Promise<void> {
        try {
            const statusMessages: Record<OrderStatus, { title: string; message: string }> = {
                [OrderStatus.PENDING]: {
                    title: 'Đơn hàng mới được tạo',
                    message: `Đơn hàng ${orderCode} của bạn đã được tạo thành công và đang chờ xác nhận.`,
                },
                [OrderStatus.PROCESSING]: {
                    title: 'Đơn hàng đã được xác nhận',
                    message: `Đơn hàng ${orderCode} của bạn đã được xác nhận và đang được xử lý.`,
                },
                [OrderStatus.SHIPPING]: {
                    title: 'Đơn hàng đang được giao',
                    message: `Đơn hàng ${orderCode} của bạn đã được xuất kho và đang trên đường giao đến bạn.`,
                },
                [OrderStatus.COMPLETED]: {
                    title: 'Đơn hàng đã hoàn thành',
                    message: `Đơn hàng ${orderCode} của bạn đã được giao thành công. Cảm ơn bạn đã mua sắm!`,
                },
                [OrderStatus.CANCELLED]: {
                    title: 'Đơn hàng đã bị hủy',
                    message: message || `Đơn hàng ${orderCode} của bạn đã bị hủy.`,
                },
            };

            const notificationData = statusMessages[status] || {
                title: 'Cập nhật đơn hàng',
                message: message || `Đơn hàng ${orderCode} của bạn đã được cập nhật.`,
            };

            await this.create(
                userId,
                notificationData.title,
                notificationData.message,
                NotificationType.ORDER,
                orderId,
                `account/orders/${orderId}`,
            );
        } catch (error) {
            this.logger.error(
                `❌ Error creating order notification for user ${userId}: ${error.message}`,
            );
            // Không throw để không ảnh hưởng đến flow chính
        }
    }

    /**
     * Tạo thông báo cho admin về đơn hàng mới
     */
    async createOrderNotificationForAdmins(
        orderId: number,
        orderCode: string,
        userId: number,
        totalAmount: number,
    ): Promise<void> {
        try {
            const adminIds = await this.getAdminUsers();
            if (adminIds.length === 0) {
                this.logger.warn('No admin users found to send order notification');
                return;
            }

            const title = 'Đơn hàng mới cần xử lý';
            const message = `Có đơn hàng mới ${orderCode} với tổng giá trị ${totalAmount.toLocaleString('vi-VN')}đ cần được xác nhận.`;

            await this.createBulk(
                adminIds,
                title,
                message,
                NotificationType.ORDER,
                orderId,
                `/admin/orders/${orderId}`,
            );
        } catch (error) {
            this.logger.error(
                `❌ Error creating order notification for admins: ${error.message}`,
            );
            // Không throw để không ảnh hưởng đến flow chính
        }
    }

    /**
     * Tạo thông báo cho admin về đơn hàng đã được thanh toán thành công
     */
    async createOrderPaymentSuccessNotificationForAdmins(
        orderId: number,
        orderCode: string,
        userId: number,
        totalAmount: number,
    ): Promise<void> {
        try {
            const adminIds = await this.getAdminUsers();
            if (adminIds.length === 0) {
                this.logger.warn('No admin users found to send payment success notification');
                return;
            }

            const title = 'Đơn hàng đã được thanh toán thành công';
            const message = `Đơn hàng ${orderCode} với tổng giá trị ${totalAmount.toLocaleString('vi-VN')}đ đã được thanh toán thành công bằng VNPay.`;

            await this.createBulk(
                adminIds,
                title,
                message,
                NotificationType.ORDER,
                orderId,
                `/admin/orders/${orderId}`,
            );
        } catch (error) {
            this.logger.error(
                `❌ Error creating payment success notification for admins: ${error.message}`,
            );
            // Không throw để không ảnh hưởng đến flow chính
        }
    }

    /**
     * Tạo thông báo cho admin về đơn hàng bị hủy bởi user
     */
    async createOrderCancellationNotificationForAdmins(
        orderId: number,
        orderCode: string,
        reason?: string,
    ): Promise<void> {
        try {
            const adminIds = await this.getAdminUsers();
            if (adminIds.length === 0) {
                this.logger.warn('No admin users found to send cancellation notification');
                return;
            }

            const title = 'Đơn hàng đã bị hủy';
            const message = reason
                ? `Đơn hàng ${orderCode} đã bị hủy, lý do: "${reason}".`
                : `Đơn hàng ${orderCode} đã bị hủy.`;

            await this.createBulk(
                adminIds,
                title,
                message,
                NotificationType.ORDER,
                orderId,
                `/admin/orders/${orderId}`,
            );
        } catch (error) {
            this.logger.error(
                `❌ Error creating cancellation notification for admins: ${error.message}`,
            );
            // Không throw để không ảnh hưởng đến flow chính
        }
    }

    /**
     * Tạo thông báo cho user về đơn hàng bị hủy bởi admin
     */
    async createOrderCancellationNotificationForUser(
        userId: number,
        orderId: number,
        orderCode: string,
        reason?: string,
    ): Promise<void> {
        try {
            const title = 'Đơn hàng đã bị hủy';
            const message = reason
                ? `Đơn hàng ${orderCode} của bạn đã bị hủy, lý do: "${reason}".`
                : `Đơn hàng ${orderCode} của bạn đã bị hủy.`;

            await this.create(
                userId,
                title,
                message,
                NotificationType.ORDER,
                orderId,
                `/account/orders/${orderId}`,
            );
        } catch (error) {
            this.logger.error(
                `❌ Error creating cancellation notification for user ${userId}: ${error.message}`,
            );
            // Không throw để không ảnh hưởng đến flow chính
        }
    }

    /**
     * Tạo thông báo cho admin khi review bị flag
     */
    async createReviewFlaggedNotificationForAdmins(
        reviewId: number,
        productId: number,
        productName?: string,
        flagReason?: string,
    ): Promise<void> {
        try {
            const adminIds = await this.getAdminUsers();
            if (adminIds.length === 0) {
                this.logger.warn('No admin users found to send review flagged notification');
                return;
            }

            const title = 'Đánh giá sản phẩm bị gắn cờ';
            const productInfo = productName ? `sản phẩm "${productName}"` : `sản phẩm ID ${productId}`;
            const reasonInfo = flagReason ? ` Lý do: ${flagReason}.` : '';
            const message = `Có đánh giá bị gắn cờ cho ${productInfo} cần được xem xét.${reasonInfo}`;

            await this.createBulk(
                adminIds,
                title,
                message,
                NotificationType.REVIEW,
                reviewId,
                `/admin/reviews/${reviewId}`,
            );
        } catch (error) {
            this.logger.error(
                `❌ Error creating review flagged notification for admins: ${error.message}`,
            );
            // Không throw để không ảnh hưởng đến flow chính
        }
    }
}