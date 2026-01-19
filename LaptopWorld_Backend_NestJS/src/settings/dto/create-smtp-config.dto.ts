import { IsString, IsNotEmpty, IsInt, IsBoolean, IsOptional, IsEmail, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateSMTPConfigDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  host: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(65535)
  @Type(() => Number)
  port: number;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  secure?: boolean;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  user: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  password: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  from_email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  from_name?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  is_active?: boolean;
}

