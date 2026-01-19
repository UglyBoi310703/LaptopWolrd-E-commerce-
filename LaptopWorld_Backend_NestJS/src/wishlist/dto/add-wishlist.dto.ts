import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToWishlistDto {
    @ApiProperty({
        description: 'ID của sản phẩm muốn thêm vào wishlist',
        example: 123,              
        minimum: 1,
        type: Number,
    })
    @IsNumber()
    @IsNotEmpty({ message: 'Product ID không được để trống' })
    @Type(() => Number)
    product_id: number;
}