import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { FlashSalesService } from './flash-sales.service';
import { FlashSaleStatus } from './entities/flash-sale.entity';

@Injectable()
export class FlashSalesCronService {
  private readonly logger = new Logger(FlashSalesCronService.name);

  constructor(private readonly flashSalesService: FlashSalesService) {}

  /**
   * Cập nhật trạng thái Flash Sale mỗi phút
   * Chuyển từ UPCOMING -> ONGOING -> ENDED
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleUpdateFlashSaleStatus() {
    this.logger.log('Bắt đầu cập nhật trạng thái Flash Sale...');
    
    try {
      await this.flashSalesService.updateAllFlashSaleStatuses();
      this.logger.log('Cập nhật trạng thái Flash Sale thành công');
    } catch (error) {
      this.logger.error('Lỗi khi cập nhật trạng thái Flash Sale:', error);
    }
  }

  /**
   * Log thống kê Flash Sale mỗi giờ (optional)
   */
  @Cron(CronExpression.EVERY_HOUR)
  async handleLogFlashSaleStats() {
    this.logger.log('Flash Sale đang chạy - Kiểm tra định kỳ');
  }
}