import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class DeleteReviewDto {
  @ApiProperty({ description: 'Lý do xoá đánh giá', example: 'Nội dung không phù hợp/vi phạm ngôn từ' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}





























