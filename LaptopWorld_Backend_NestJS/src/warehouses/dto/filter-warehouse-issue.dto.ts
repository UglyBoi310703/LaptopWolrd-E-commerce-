import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsDateString } from 'class-validator';
import { IssueStatus } from '../entities/warehouse-issue.entity';

export class FilterWarehouseIssueDto {
  @ApiPropertyOptional({
    enum: IssueStatus,
    description: 'Lọc theo trạng thái phiếu xuất',
  })
  @IsOptional()
  @IsEnum(IssueStatus)
  status?: IssueStatus;

  @ApiPropertyOptional({
    description: 'Ngày bắt đầu (YYYY-MM-DD). Nếu chỉ có startDate, lấy từ ngày đó về sau',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Ngày kết thúc (YYYY-MM-DD). Nếu chỉ có endDate, lấy từ ngày đó đổ về trước',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

