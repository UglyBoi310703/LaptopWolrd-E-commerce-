import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsInt, IsUrl } from 'class-validator';

export class CreatePaymentMethodDto {
    @ApiProperty()
    @IsString()
    code: string;

    @ApiProperty()
    @IsString()
    name: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsUrl()
    icon_url?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    icon_public_id?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsInt()
    display_order?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    is_active?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    config?: Record<string, any>;
}
