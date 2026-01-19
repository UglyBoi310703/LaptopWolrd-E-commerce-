import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { UsersService } from '../users/users.service';
import { ProductsService } from '../products/products.service';
import { FlashSalesService } from '../flash-sales/flash-sales.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    private readonly usersService: UsersService,
    private readonly productsService: ProductsService,
    private readonly flashSalesService: FlashSalesService,
  ) { }

  private async getOrCreateCart(userId: number) {
    let cart = await this.cartRepository.findOne({
      where: { user_id: userId },
      relations: ['items', 'items.product'],
    });
    if (!cart) {
      const user = await this.usersService.findOne(userId);
      cart = this.cartRepository.create({
        user_id: userId,
        user: user,
        items: [],
      });
      cart = await this.cartRepository.save(cart);
    }
    return cart;
  }

  async findCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);
    
    // Đảm bảo mỗi product trong cart có available_quantity
    if (cart.items && cart.items.length > 0) {
      // Sync stock quantity cho tất cả products trong cart
      const productIds = cart.items.map(item => item.product.product_id);
      await this.productsService.syncStockQuantityForProducts(productIds);
      
      // Reload cart để có stock_quantity và reserved_quantity mới nhất
      const reloadedCart = await this.cartRepository.findOne({
        where: { user_id: userId },
        relations: ['items', 'items.product', 'items.product.category', 'items.product.images', 'items.product.brand'],
      });
      
      if (reloadedCart) {
        // Lấy tất cả product IDs để kiểm tra Flash Sale
        const productIds = reloadedCart.items.map(item => item.product?.product_id).filter(Boolean);
        
        // Kiểm tra Flash Sale cho tất cả sản phẩm (song song để tối ưu)
        const flashSalePromises = productIds.map(productId =>
          this.flashSalesService.findActiveFlashSaleProduct(productId)
        );
        const flashSaleResults = await Promise.all(flashSalePromises);
        
        // Tạo map để tra cứu nhanh
        const flashSaleMap = new Map();
        productIds.forEach((productId, index) => {
          if (flashSaleResults[index]) {
            flashSaleMap.set(productId, flashSaleResults[index]);
          }
        });
        
        // Tính available_quantity và thêm flash_sale_price cho mỗi product trong cart items
        for (const item of reloadedCart.items) {
          if (item.product) {
            // Tạo object mới với available_quantity thay vì set trực tiếp vào product
            const availableQuantity = Math.max(
              0,
              item.product.stock_quantity - item.product.reserved_quantity,
            );
            
            // Lấy Flash Sale info từ map
            const activeFlashSale = flashSaleMap.get(item.product.product_id);
            
            // Tạo product object mới với available_quantity và flash_sale_price nếu có
            item.product = {
              ...item.product,
              available_quantity: availableQuantity,
              ...(activeFlashSale && {
                flash_sale_price: activeFlashSale.flashSaleProduct.flash_sale_price,
                is_flash_sale: true,
              }),
            } as any;
          }
        }
        return reloadedCart;
      }
    }
    
    return cart;
  }

  async addItem(userId: number, dto: AddCartItemDto) {
    const cart = await this.getOrCreateCart(userId);
    const product = await this.productsService.findOne(dto.product_id);
    const availableQuantity = await this.productsService.getAvailableQuantity(dto.product_id);
    
    if (dto.quantity > availableQuantity) {
      throw new BadRequestException(
        `Số lượng sản phẩm trong giỏ hàng của bạn vượt quá tồn kho có sẵn.`,
      );
    }
    const existing = cart.items.find((item) => item.product.product_id === product.product_id);
    if (existing) {
      const newTotalQuantity = existing.quantity + dto.quantity;
      if (newTotalQuantity > availableQuantity) {
        throw new BadRequestException(
          `Số lượng sản phẩm trong giỏ hàng của bạn vượt quá tồn kho có sẵn.`,
        );
      }
      existing.quantity += dto.quantity;
      await this.cartItemRepository.save(existing);
    } else {
      const cartItem = this.cartItemRepository.create({
        cart,
        product,
        quantity: dto.quantity,
      });
      cart.items.push(await this.cartItemRepository.save(cartItem));
    }
    // Trả về cart với available_quantity
    return this.findCart(userId);
  }

  async updateItem(userId: number, itemId: number, dto: UpdateCartItemDto) {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.cart_item_id === itemId);
    if (!item) {
      throw new NotFoundException('Cart item not found');
    }
    const availableQuantity = await this.productsService.getAvailableQuantity(
      item.product.product_id,
    );
    
    // Nếu đang cập nhật số lượng, cần kiểm tra lại available_quantity
    // Nếu giảm số lượng, không cần kiểm tra
    if (dto.quantity > item.quantity) {
      // Đang tăng số lượng, cần kiểm tra available_quantity
      const additionalQuantity = dto.quantity - item.quantity;
      const currentReservedInCart = item.quantity;
      // Available quantity đã trừ đi reserved_quantity, nhưng chưa trừ đi số lượng trong cart hiện tại
      // Vì vậy available_quantity thực tế = availableQuantity + currentReservedInCart
      const actualAvailable = availableQuantity + currentReservedInCart;
      if (dto.quantity > actualAvailable) {
        throw new BadRequestException(
          `Số lượng vượt quá tồn kho có sẵn. Có sẵn: ${actualAvailable}, yêu cầu: ${dto.quantity}`,
        );
      }
    }
    
    if (dto.quantity === 0) {
      await this.cartItemRepository.remove(item);
    } else {
      item.quantity = dto.quantity;
      await this.cartItemRepository.save(item);
    }
    // Trả về cart với available_quantity
    return this.findCart(userId);
  }

  async removeItem(userId: number, itemId: number) {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.cart_item_id === itemId);
    if (!item) {
      throw new NotFoundException('Cart item not found');
    }
    await this.cartItemRepository.remove(item);
    // Trả về cart với available_quantity
    return this.findCart(userId);
  }

  async clearCart(userId: number) {
    const cart = await this.getOrCreateCart(userId);
    await this.cartItemRepository.remove(cart.items);
    cart.items = [];
    return cart;
  }

  async mergeGuestCart(userId: number, guestItems: AddCartItemDto[]) {
    const cart = await this.getOrCreateCart(userId);
    for (const item of guestItems) {
      await this.addItem(userId, item);
    }
    return cart;
  }
}
