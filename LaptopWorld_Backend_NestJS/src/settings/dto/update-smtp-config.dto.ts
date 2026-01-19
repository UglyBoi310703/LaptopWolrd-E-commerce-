import { PartialType } from '@nestjs/mapped-types';
import { CreateSMTPConfigDto } from './create-smtp-config.dto';
import { IsString, IsOptional, IsInt, IsBoolean, IsEmail, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UpdateSMTPConfigDto extends PartialType(CreateSMTPConfigDto) {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  host?: string;

  @ApiPropertyOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  @Type(() => Number)
  @IsOptional()
  port?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  secure?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  user?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  password?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  from_email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  from_name?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  is_active?: boolean;
}

