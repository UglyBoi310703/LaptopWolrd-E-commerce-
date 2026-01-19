/**
 * User Service
 * Handles user profile and address management
 * Updated to match backend API structure
 */

import { apiClient } from "./apiClient";
import {
  UserProfileResponseDto,
  UpdateProfileDto,
  ChangePasswordDto,
  AddressResponseDto,
  CreateAddressDto,
  UpdateAddressDto,
  PaginatedResponse,
} from "@/types/api";

export const userService = {
  /**
   * Get user profile
   * GET /users/me
   */
  getProfile: async (): Promise<UserProfileResponseDto> => {
    const response = await apiClient.get<any>("/users/me");
    return response.data;
  },

  /**
   * Update user profile
   * PATCH /users/profile
   */
  updateProfile: async (data: UpdateProfileDto): Promise<UserProfileResponseDto> => {
    return apiClient.patch<UserProfileResponseDto>("/users/me/profile", data);
  },

  /**
   * Get user addresses 
   * GET /addresses
   */
  getAddresses: async (): Promise<PaginatedResponse<AddressResponseDto>> => {
    const response = await apiClient.get<PaginatedResponse<AddressResponseDto>>("/addresses");
    return response.data.data;
  },

  /**
   * Add new address
   * POST /addresses
   */
  addAddress: async (data: CreateAddressDto): Promise<AddressResponseDto> => {
    return apiClient.post<AddressResponseDto>("/addresses", data);
  },

  /**
   * Update address
   * PATCH /addresses/:id
   */
  updateAddress: async (
    addressId: number,
    data: UpdateAddressDto
  ): Promise<AddressResponseDto> => {
    return apiClient.patch<AddressResponseDto>(`/addresses/${addressId}`, data);
  },

  /**
   * Delete address
   * DELETE /addresses/:id
   */
  deleteAddress: async (addressId: number): Promise<void> => {
    await apiClient.delete(`/addresses/${addressId}`);
  },

  /**
   * Set default address
   * PATCH /addresses/:id/set-default
   */
  setDefaultAddress: async (addressId: number): Promise<AddressResponseDto> => {
    return apiClient.patch<AddressResponseDto>(`/addresses/${addressId}/set-default`, {});
  },

  /**
   * Update user avatar
   * PATCH /users/me/avatar
   */
  updateAvatar: async (avatarUrl: string): Promise<UserProfileResponseDto> => {
    return apiClient.patch<UserProfileResponseDto>("/users/me/avatar", {
      avatar_url: avatarUrl,
    });
  },

  /**
   * Change password
   * PATCH /users/me/password
   */
  changePassword: async (data: ChangePasswordDto): Promise<void> => {
    await apiClient.patch("/users/me/password", data);
  },
};
