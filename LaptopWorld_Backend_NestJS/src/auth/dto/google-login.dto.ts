// src/auth/dto/google-login.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class GoogleLoginDto {
  @ApiProperty({ description: 'ID token từ Google' })
  @IsString()
  idToken: string;
}