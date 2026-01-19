/**
 * Cart Service
 * Handles shopping cart operations
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import {
  CartResponseDto,
  CartItemResponseDto,
  AddCartItemDto,
  UpdateCartItemDto,
} from "@/types/api";

export const cartService = {
  /**
   * Get current user's cart
   * GET /cart
   */
  getCart: async (): Promise<CartResponseDto> => {
    const response = await apiClient.get<any>("/cart"); 
    // Handle response wrapper: { success: true, data: {...} } or direct data
    let cartData: any;
    if (response.success && response.data) {
      cartData = response.data;
    } else {
      cartData = response;
    }

    // Calculate total_items and total_price if not provided by backend
    if (!cartData.total_items && cartData.items) {
      cartData.total_items = cartData.items.reduce(
        (sum: number, item: CartItemResponseDto) => sum + item.quantity,
        0
      );
    }

    if (!cartData.total_price && cartData.items) {
      cartData.total_price = cartData.items.reduce(
        (sum: number, item: CartItemResponseDto) => {
          const price = item.product.flash_sale_price 
            ? parseFloat(item.product.flash_sale_price.toString())
            : parseFloat(item.product.selling_price.toString());
          return sum + price * item.quantity;
        },
        0
      );
    }

    return cartData as CartResponseDto;
  },

  /**
   * Add product to cart
   * POST /cart/items
   */
  addToCart: async (productId: number, quantity: number = 1): Promise<CartItemResponseDto> => {
    const data: AddCartItemDto = {
      product_id: productId,
      quantity,
    };
    return apiClient.post<CartItemResponseDto>("/cart/items", data);
  },

  /**
   * Update cart item quantity
   * PATCH /cart/:cart_item_id
   */
  updateCartItem: async (
    cartItemId: number,
    quantity: number
  ): Promise<CartItemResponseDto> => {
    const data: UpdateCartItemDto = { quantity };
    return apiClient.patch<CartItemResponseDto>(`/cart/${cartItemId}`, data);
  },

  /**
   * Remove product from cart
   * DELETE /cart/:cart_item_id
   */
  removeFromCart: async (cartItemId: number): Promise<void> => {
    await apiClient.delete(`/cart/${cartItemId}`);
  },

  /**
   * Merge guest cart items to user cart after login
   * POST /cart/merge
   */
  mergeCart: async (items: AddCartItemDto[]): Promise<void> => {
    await apiClient.post("/cart/merge", items);
  },
};
