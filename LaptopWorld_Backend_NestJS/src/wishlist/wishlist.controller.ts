import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { WishlistService } from './wishlist.service';
import { AddToWishlistDto } from './dto/add-wishlist.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('wishlist')
@ApiBearerAuth()
@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
    constructor(private readonly wishlistService: WishlistService) { }

    @Get()
    async getWishlist(@CurrentUser() user: any): Promise<{ success: boolean; data: any[] }> {
        const wishlists = await this.wishlistService.getWishlist(user.user_id);
        const data = wishlists.map((item) => ({
            wishlist_id: item.wishlist_id,
            product: {
                product_id: item.product.product_id,
                product_name: item.product.product_name,
                slug: item.product.slug,
                selling_price: item.product.selling_price,
                original_price: item.product.original_price,
                stock_quantity: item.product.stock_quantity,
                average_rating: 0,
                brand: item.product.brand,
                images: item.product.images,
                
            },
            added_at: item.added_at,
        }));

        return { success: true, data };
    }

    @Post('add')
    async addToWishlist(
        @CurrentUser() user: any,
        @Body() addToWishlistDto: AddToWishlistDto,
    ): Promise<{ success: boolean; message: string; data: any }> {
        const result = await this.wishlistService.addToWishlist(user.user_id, addToWishlistDto);
        return {
            success: true,
            message: 'Đã thêm vào danh sách yêu thích',
            data: {
                wishlist_id: result.wishlist_id,
                product_id: result.product_id,
                added_at: result.added_at,
            },
        };
    }

    @Delete(':wishlistId')
    async removeFromWishlist(
        @CurrentUser() user: any,
        @Param('wishlistId') wishlistId: number,
    ): Promise<{ success: boolean; message: string }> {
        await this.wishlistService.removeFromWishlist(user.user_id, wishlistId);
        return { success: true, message: 'Đã xóa khỏi danh sách yêu thích' };
    }

    @Get('check/:productId')
    async checkWishlist(
        @CurrentUser() user: any,
        @Param('productId') productId: number,
    ): Promise<{ success: boolean; data: any }> {
        const data = await this.wishlistService.checkWishlist(user.user_id, productId);
        return { success: true, data };
    }
}
