import { IsString, IsOptional, IsEmail, MaxLength, IsObject, ValidateNested } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsVietnamPhoneNumber } from '../../common/validators/vietnam-phone.validator';

export class UpdateStoreInfoDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({ example: '0912345678' })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  @IsVietnamPhoneNumber()
  phone?: string;

  @ApiPropertyOptional({
    description: 'Social links dưới dạng object: { facebook: "url", twitter: "url", ... }',
    example: { facebook: 'https://facebook.com/store', twitter: 'https://twitter.com/store' },
  })
  @IsObject()
  @IsOptional()
  social_links?: Record<string, string>;

  @ApiPropertyOptional({ description: 'Logo cho desktop/tablet public ID' })
  @IsString()
  @IsOptional()
  logo_desktop_tablet_public_id?: string;
  @ApiPropertyOptional({ description: 'Logo cho mobile public ID' })
  @IsString()
  @IsOptional()
  logo_mobile_public_id?: string;
  @ApiPropertyOptional({ description: 'Favicon public ID' })
  @IsString()
  @IsOptional()
  favicon_public_id?: string;
  @ApiPropertyOptional({ description: 'Logo cho footer public ID' })
  @IsString()
  @IsOptional()
  logo_footer_public_id?: string;

  @ApiPropertyOptional({ description: 'Logo cho desktop/tablet URL' })
  @IsString()
  @IsOptional()
  logo_desktop_tablet_url?: string;

  @ApiPropertyOptional({ description: 'Logo cho mobile URL' })
  @IsString()
  @IsOptional()
  logo_mobile_url?: string;

  @ApiPropertyOptional({ description: 'Favicon URL' })
  @IsString()
  @IsOptional()
  favicon_url?: string;

  @ApiPropertyOptional({ description: 'Logo cho footer URL' })
  @IsString()
  @IsOptional()
  logo_footer_url?: string;

}

