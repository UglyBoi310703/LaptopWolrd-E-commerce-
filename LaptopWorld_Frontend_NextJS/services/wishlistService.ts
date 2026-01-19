/**
 * Wishlist Service
 * Handles wishlist operations
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import { PaginatedResponse, WishlistItemResponseDto } from "@/types/api";

export const wishlistService = {
  /**
   * Get user's wishlist
   * GET /wishlist
   */
  getWishlist: async (): Promise<PaginatedResponse<WishlistItemResponseDto>> => {
    const response = await apiClient.get<PaginatedResponse<WishlistItemResponseDto>>("/wishlist");
    return response.data ?? [];
  },

  /**
   * Add product to wishlist
   * POST /wishlist/:product_id
   */
  addToWishlist: async (productId: number): Promise<void> => {
    await apiClient.post(`/wishlist/add`, { product_id: productId });
  },

  /**
   * Remove product from wishlist
   * DELETE /wishlist/:product_id
   */
  removeFromWishlist: async (productId: number): Promise<void> => {
    await apiClient.delete(`/wishlist/${productId}`); 
  },

  isInWishlist: async (productId: number): Promise<boolean> => {
    const response = await apiClient.get<boolean>(`/wishlist/check/${productId}`);
    return response ?? false;
  },
};
