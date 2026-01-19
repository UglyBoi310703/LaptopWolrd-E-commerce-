import { Controller, Delete, Get, Param, Put, Query, UseGuards, ParseIntPipe, DefaultValuePipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) { }
    
    @Get()
    @ApiOperation({
        summary: 'Lấy danh sách thông báo',
        description: 'Lấy danh sách thông báo của user hiện tại với phân trang và lọc theo trạng thái đã đọc/chưa đọc',
    })
    @ApiQuery({ name: 'page', required: false, type: Number, description: 'Số trang (mặc định: 1)', example: 1 })
    @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Số lượng thông báo mỗi trang (mặc định: 20, tối đa: 100)', example: 20 })
    @ApiQuery({ name: 'is_read', required: false, type: String, description: 'Lọc theo trạng thái đã đọc: "true" hoặc "false"', example: 'false' })
    @ApiResponse({
        status: 200,
        description: 'Lấy danh sách thông báo thành công',
        schema: {
            type: 'object',
            properties: {
                success: { type: 'boolean', example: true },
                data: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            notification_id: { type: 'number', example: 1 },
                            title: { type: 'string', example: 'Đơn hàng đã bị hủy' },
                            message: { type: 'string', example: 'Đơn hàng #ORD123 của bạn đã bị hủy' },
                            type: { type: 'string', enum: ['order', 'payment', 'review', 'promotion', 'system'], example: 'order' },
                            reference_id: { type: 'number', nullable: true, example: 123 },
                            link_url: { type: 'string', nullable: true, example: 'account/orders/123' },
                            is_read: { type: 'boolean', example: false },
                            created_at: { type: 'string', format: 'date-time', example: '2026-01-04T15:30:00.000Z' },
                        },
                    },
                },
                meta: {
                    type: 'object',
                    properties: {
                        page: { type: 'number', example: 1 },
                        limit: { type: 'number', example: 20 },
                        total: { type: 'number', example: 50 },
                        unread_count: { type: 'number', example: 15 },
                    },
                },
            },
        },
    })
    async getNotifications(
        @CurrentUser() user: any,
        @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
        @Query('is_read') isRead?: string,
    ): Promise<{ success: boolean; data: any[]; meta: any }> {
        // Normalize page and limit (same logic as service)
        const normalizedPage = Math.max(1, Math.floor(page || 1));
        const normalizedLimit = Math.max(1, Math.min(100, Math.floor(limit || 20)));

        const isReadBool = isRead === 'true' ? true : isRead === 'false' ? false : undefined;
        const { data: notifications, total } = await this.notificationsService.getNotifications(
            user.user_id,
            normalizedPage,
            normalizedLimit,
            isReadBool,
        );

        const unreadCount = await this.notificationsService.getUnreadCount(user.user_id);

        return {
            success: true,
            data: notifications.map((n) => ({
                notification_id: n.notification_id,
                title: n.title,
                message: n.message,
                type: n.type,
                reference_id: n.reference_id,
                link_url: n.link_url,
                is_read: n.is_read,
                created_at: n.created_at,
            })),
            meta: {
                page: normalizedPage,
                limit: normalizedLimit,
                total,
                unread_count: unreadCount,
            },
        };
    }

    @Get('unread-count')
    @ApiOperation({
        summary: 'Lấy số lượng thông báo chưa đọc',
        description: 'Lấy tổng số thông báo chưa đọc của user hiện tại',
    })
    @ApiResponse({
        status: 200,
        description: 'Lấy số lượng thông báo chưa đọc thành công',
        schema: {
            type: 'object',
            properties: {
                success: { type: 'boolean', example: true },
                data: {
                    type: 'object',
                    properties: {
                        unread_count: { type: 'number', example: 15 },
                    },
                },
            },
        },
    })
    async getUnreadCount(@CurrentUser() user: any): Promise<{ success: boolean; data: any }> {
        const unreadCount = await this.notificationsService.getUnreadCount(user.user_id);
        return { success: true, data: { unread_count: unreadCount } };
    }

    @Put('read-all')
    @ApiOperation({
        summary: 'Đánh dấu tất cả thông báo đã đọc',
        description: 'Đánh dấu tất cả thông báo chưa đọc của user hiện tại thành đã đọc',
    })
    @ApiResponse({
        status: 200,
        description: 'Đánh dấu tất cả thông báo đã đọc thành công',
        schema: {
            type: 'object',
            properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Đã đánh dấu tất cả thông báo đã đọc' },
            },
        },
    })
    async markAllAsRead(@CurrentUser() user: any): Promise<{ success: boolean; message: string }> {
        await this.notificationsService.markAllAsRead(user.user_id);
        return { success: true, message: 'Đã đánh dấu tất cả thông báo đã đọc' };
    }

    @Put(':notificationId/read')
    @ApiOperation({
        summary: 'Đánh dấu một thông báo đã đọc',
        description: 'Đánh dấu một thông báo cụ thể đã đọc',
    })
    @ApiParam({ name: 'notificationId', type: Number, description: 'ID của thông báo', example: 1 })
    @ApiResponse({
        status: 200,
        description: 'Đánh dấu thông báo đã đọc thành công',
        schema: {
            type: 'object',
            properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Đã đánh dấu đã đọc' },
            },
        },
    })
    @ApiResponse({
        status: 404,
        description: 'Không tìm thấy thông báo',
    })
    async markAsRead(
        @CurrentUser() user: any,
        @Param('notificationId', ParseIntPipe) notificationId: number,
    ): Promise<{ success: boolean; message: string }> {
        await this.notificationsService.markAsRead(notificationId, user.user_id);
        return { success: true, message: 'Đã đánh dấu đã đọc' };
    }

    @Delete(':notificationId')
    @ApiOperation({
        summary: 'Xóa một thông báo',
        description: 'Xóa một thông báo cụ thể của user hiện tại',
    })
    @ApiParam({ name: 'notificationId', type: Number, description: 'ID của thông báo', example: 1 })
    @ApiResponse({
        status: 200,
        description: 'Xóa thông báo thành công',
        schema: {
            type: 'object',
            properties: {
                success: { type: 'boolean', example: true },
                message: { type: 'string', example: 'Đã xóa thông báo' },
            },
        },
    })
    @ApiResponse({
        status: 404,
        description: 'Không tìm thấy thông báo',
    })
    async delete(
        @CurrentUser() user: any,
        @Param('notificationId', ParseIntPipe) notificationId: number,
    ): Promise<{ success: boolean; message: string }> {
        await this.notificationsService.delete(notificationId, user.user_id);
        return { success: true, message: 'Đã xóa thông báo' };
    }
}

