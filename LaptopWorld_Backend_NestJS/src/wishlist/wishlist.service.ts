import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wishlist } from './entities/wishlist.entity';
import { AddToWishlistDto } from './dto/add-wishlist.dto';
import { Product } from '../products/entities/product.entity';

@Injectable()
export class WishlistService {
    constructor(
        @InjectRepository(Wishlist)
        private readonly wishlistRepository: Repository<Wishlist>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
    ) { }

    async addToWishlist(userId: number, addToWishlistDto: AddToWishlistDto): Promise<Wishlist> {
        const product = await this.productRepository.findOne({
            where: { product_id: addToWishlistDto.product_id },
        });

        if (!product) {
            throw new BadRequestException('Sản phẩm không tồn tại');
        }

        const existingWishlist = await this.wishlistRepository.findOne({
            where: {
                user_id: userId,
                product_id: addToWishlistDto.product_id,
            },
        });

        if (existingWishlist) {
            throw new BadRequestException('Sản phẩm đã trong danh sách yêu thích');
        }

        const wishlist = this.wishlistRepository.create({
            user_id: userId,
            product_id: addToWishlistDto.product_id,
        });

        return this.wishlistRepository.save(wishlist);
    }

    async getWishlist(userId: number): Promise<Wishlist[]> {
        return this.wishlistRepository.find({
            where: { user_id: userId },
            relations: ['product', 'product.brand', 'product.images'],
            order: { added_at: 'DESC' },
        });
    }

    async removeFromWishlist(userId: number, productId: number): Promise<void> {
        await this.wishlistRepository.delete({
            user_id: userId,
            product_id: productId,
        });
    }

    async checkWishlist(userId: number, productId: number): Promise<{ is_in_wishlist: boolean; wishlist_id?: number }> {
        const wishlist = await this.wishlistRepository.findOne({
            where: {
                user_id: userId,
                product_id: productId,
            },
        });

        return {
            is_in_wishlist: !!wishlist,
            wishlist_id: wishlist?.wishlist_id,
        };
    }
}
