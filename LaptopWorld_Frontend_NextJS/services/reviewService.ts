/**
 * Review Service
 * Handles product reviews and ratings
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import {
  ReviewResponseDto,
  CreateReviewDto,
  UpdateReviewDto,
  ProductReviewsResponseDto,
  PaginationQueryDto,
} from "@/types/api";

const normalizePaginatedReviews = (response: any): ProductReviewsResponseDto => {
  const unwrap = (res: any) => res?.data?.data ?? res?.data ?? res;
  const data = unwrap(response) ?? {};

  return {
    items: data.items ?? [],
    total: data.total ?? data.items?.length ?? 0,
    page: data.page ?? 1,
    limit: data.limit ?? data.items?.length ?? 10,
    totalPages: data.totalPages ?? 1,
    averageRating: data.averageRating,
    ratingDistribution: data.ratingDistribution,
  };
};

export const reviewService = {
  /**
   * Get product reviews
   * GET /reviews/product/:product_id?page=1&limit=10
   */
  getProductReviews: async (
    productId: number,
    pagination?: PaginationQueryDto
  ): Promise<ProductReviewsResponseDto> => {
    const response = await apiClient.get<any>(
      `/reviews/product/${productId}`,
      pagination
    );

    return normalizePaginatedReviews(response);
  },

  /**
   * Create product review
   * POST /reviews
   */
  addReview: async (data: CreateReviewDto): Promise<ReviewResponseDto> => {
    return apiClient.post<ReviewResponseDto>("/reviews", data);
  },

  /**
   * Update own review
   * PATCH /reviews/:id
   */
  updateReview: async (reviewId: number, data: UpdateReviewDto): Promise<ReviewResponseDto> => {
    return apiClient.patch<ReviewResponseDto>(`/reviews/${reviewId}`, data);
  },

  /**
   * Delete review (admin soft delete supports reason)
   * DELETE /reviews/:id
   */
  deleteReview: async (reviewId: number, reason?: string): Promise<void> => {
    await apiClient.request<void>("DELETE", `/reviews/${reviewId}`, {
      body: reason ? { reason } : undefined,
    });
  },

  /**
   * Get flagged reviews (Admin)
   * GET /reviews/flagged
   */
  getFlaggedReviews: async (
    pagination?: PaginationQueryDto
  ): Promise<ProductReviewsResponseDto> => {
    const response = await apiClient.get<any>("/reviews/flagged", pagination);
    return normalizePaginatedReviews(response);
  },

  /**
   * Get current user's reviews
   * GET /reviews/me
   */
  getMyReviews: async (
    pagination?: PaginationQueryDto
  ): Promise<ProductReviewsResponseDto> => {
    const response = await apiClient.get<any>("/reviews/me", pagination);
    return normalizePaginatedReviews(response);
  },

  /**
   * Get reviews by order (current user)
   * GET /reviews/order/:order_id
   */
  getOrderReviews: async (
    orderId: number,
    pagination?: PaginationQueryDto
  ): Promise<ProductReviewsResponseDto> => {
    const response = await apiClient.get<any>(`/reviews/order/${orderId}`, pagination);
    return normalizePaginatedReviews(response);
  },
};
