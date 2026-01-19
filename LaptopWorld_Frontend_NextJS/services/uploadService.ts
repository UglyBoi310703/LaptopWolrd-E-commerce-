/**
 * uploadService.ts – PHIÊN BẢN HOÀN CHỈNH & KHỚP VỚI BACKEND
 * - Avatar & Category: 1 ảnh (field name: "file")
 * - Product: nhiều ảnh (field name: "files", luôn trả về array)
 * - Upload từ URL: hỗ trợ cả 1 và nhiều URLs
 * - DELETE IMAGE từ Cloudinary
 * - REPLACE IMAGE: Upload mới & tự động xóa ảnh cũ
 */

import { apiClient } from "./apiClient";

export interface UploadImageResponse {
  image_url: string;
  image_public_id: string;
  filename?: string;
  size?: number;
}

export interface DeleteImageResponse {
  success: boolean;
  message?: string;
  result?: string; // 'ok' hoặc 'not_found'
}

export const uploadService = {
  // ══════════════════════════════════════════════════════════════
  // 1. UPLOAD 1 ẢNH – Avatar & Category
  // Field name: "file"
  // Response: Object
  // ══════════════════════════════════════════════════════════════

  uploadDesktopTabletLogo: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/store-logo/desktop-tablet");
  },

  uploadMobileLogo: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/store-logo/mobile");
  },

  uploadFavicon: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/store-logo/favicon");
  },

  uploadFooterLogo: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/store-logo/footer");
  },

  uploadAvatar: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/avatar");
  },

  uploadCategoryImage: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/category-image");
  },
  
  /**
   * Upload category image từ URL
   */
  uploadCategoryFromUrl: async (url: string): Promise<UploadImageResponse> => {
    if (!url || !url.trim()) {
      throw new Error("URL không được để trống");
    }

    // Validate URL format
    try {
      new URL(url.trim());
    } catch {
      throw new Error("URL không hợp lệ");
    }

    try {
      const response = await apiClient.post<any>(
        "/upload/category-image-from-url",
        { imageUrl: url }
      );
      
      const data = response?.data || response;

      const imageUrl = data?.image_url || data?.imageUrl || data?.secure_url || data?.url;
      const publicId = data?.image_public_id || data?.publicId || data?.public_id;

      if (!imageUrl || !publicId) {
        throw new Error("Upload thất bại – không nhận được URL ảnh từ server");
      }

      return {
        image_url: imageUrl,
        image_public_id: publicId,
        filename: data.filename,
        size: data.size,
      };
    } catch (error: any) {
      console.error("Upload category from URL failed:", error);
      const errorMessage = error.response?.data?.message || error.message || "Upload từ URL thất bại";
      throw new Error(errorMessage);
    }
  },

  uploadBrandImage: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/brand-image");
  },

  uploadBrandImageFromUrl: async (url: string): Promise<UploadImageResponse> => {
    if (!url || !url.trim()) {
      throw new Error("URL không được để trống");
    }

    // Validate URL format
    try {
      new URL(url.trim());
    } catch {
      throw new Error("URL không hợp lệ");
    }

    try {
      const response = await apiClient.post<any>(
        "/upload/brand-image-from-url",
        { imageUrl: url }
      );
      
      const data = response?.data || response;

      const imageUrl = data?.image_url || data?.imageUrl || data?.secure_url || data?.url;
      const publicId = data?.image_public_id || data?.publicId || data?.public_id;

      if (!imageUrl || !publicId) {
        throw new Error("Upload thất bại – không nhận được URL ảnh từ server");
      }

      return {
        image_url: imageUrl,
        image_public_id: publicId,
        filename: data.filename,
        size: data.size,
      };
    } catch (error: any) {
      console.error("Upload brand image from URL failed:", error);
      const errorMessage = error.response?.data?.message || error.message || "Upload từ URL thất bại";
      throw new Error(errorMessage);
    }
  },

  uploadPaymentMethodImage: async (file: File): Promise<UploadImageResponse> => {
    return uploadService._uploadSingle(file, "/upload/payment-method-image");
  },
  uploadPaymentMethodImageFromUrl: async (url: string): Promise<UploadImageResponse> => {
    if (!url || !url.trim()) {
      throw new Error("URL không được để trống");
    }

    // Validate URL format
    try {
      new URL(url.trim());
    } catch {
      throw new Error("URL không hợp lệ");
    }

    try {
      const response = await apiClient.post<any>(
        "/upload/payment-method-image-from-url",
        { imageUrl: url }
      );
      
      const data = response?.data || response;

      const imageUrl = data?.image_url || data?.imageUrl || data?.secure_url || data?.url;
      const publicId = data?.image_public_id || data?.publicId || data?.public_id;

      if (!imageUrl || !publicId) {
        throw new Error("Upload thất bại – không nhận được URL ảnh từ server");
      }

      return {
        image_url: imageUrl,
        image_public_id: publicId,
        filename: data.filename,
        size: data.size,
      };
    } catch (error: any) {
      console.error("Upload payment method image from URL failed:", error);
      const errorMessage = error.response?.data?.message || error.message || "Upload từ URL thất bại";
      throw new Error(errorMessage);
    }
  },
  // ══════════════════════════════════════════════════════════════
  // 2. UPLOAD NHIỀU ẢNH – Product (LUÔN TRẢ VỀ ARRAY)
  // ══════════════════════════════════════════════════════════════
  
  /**
   * Upload nhiều ảnh sản phẩm từ FILES (hoặc 1 ảnh)
   * Field name: "files"
   * Backend endpoint: POST /upload/product-images
   * Response: Array
   */
  uploadProductImages: async (files: File[]): Promise<UploadImageResponse[]> => {
    if (!files || files.length === 0) {
      return [];
    }

    // Validate tất cả file trước khi upload
    const validation = uploadService.validateFiles(files);
    if (!validation.valid) {
      throw new Error(validation.errors[0]);
    }

    const formData = new FormData();
    files.forEach(file => formData.append("files", file));

    try {
      const response = await apiClient.post<any>("/upload/product-images", formData);
      const data = response?.data || response;

      let results: any[] = [];
      
      if (Array.isArray(data)) {
        results = data;
      } else if (data?.images && Array.isArray(data.images)) {
        results = data.images;
      } else if (data?.data && Array.isArray(data.data)) {
        results = data.data;
      } else {
        console.error("Cấu trúc phản hồi không hợp lệ:", data);
        throw new Error("Cấu trúc phản hồi không hợp lệ từ server");
      }

      if (results.length !== files.length) {
        console.warn(
          `Số lượng ảnh upload (${results.length}) khác với số lượng file gửi (${files.length})`
        );
      }

      const mappedResults = results.map((item: any) => ({
        image_url: item.image_url || item.imageUrl || item.secure_url || item.url,
        image_public_id: item.image_public_id || item.publicId || item.public_id,
        filename: item.filename || item.original_filename,
        size: item.bytes || item.size,
      }));

      const invalidResults = mappedResults.filter(
        r => !r.image_url || !r.image_public_id
      );
      
      if (invalidResults.length > 0) {
        console.error("Một số ảnh không có URL hoặc public_id:", invalidResults);
        throw new Error(`${invalidResults.length} ảnh không upload thành công`);
      }

      return mappedResults;
    } catch (error: any) {
      console.error("Upload product images failed:", error);
      const errorMessage = error.response?.data?.message || error.message || "Upload ảnh thất bại";
      throw new Error(errorMessage);
    }
  },

  /**
   * Upload ảnh sản phẩm từ URL(s)
   * Backend endpoint: POST /upload/product-images-from-urls
   * Body: { imageUrls: string | string[] }
   * Response: Array
   */
  uploadProductImagesFromUrls: async (
    urls: string | string[]
  ): Promise<UploadImageResponse[]> => {
    const urlArray = Array.isArray(urls) ? urls : [urls];
    
    if (urlArray.length === 0) {
      return [];
    }

    // Validate URLs
    urlArray.forEach(url => {
      if (!url || !url.trim()) {
        throw new Error("URL không được để trống");
      }
      try {
        new URL(url.trim());
      } catch {
        throw new Error(`URL không hợp lệ: ${url}`);
      }
    });

    try {
      const response = await apiClient.post<any>(
        "/upload/product-images-from-urls",
        { imageUrls: urlArray }
      );
      
      const data = response?.data || response;

      let results: any[] = [];
      
      if (Array.isArray(data)) {
        results = data;
      } else if (data?.data && Array.isArray(data.data)) {
        results = data.data;
      } else {
        console.error("Cấu trúc phản hồi không hợp lệ:", data);
        throw new Error("Cấu trúc phản hồi không hợp lệ từ server");
      }

      const mappedResults = results.map((item: any) => ({
        image_url: item.image_url || item.imageUrl || item.secure_url || item.url,
        image_public_id: item.image_public_id || item.publicId || item.public_id,
        filename: item.filename,
        size: item.size,
      }));

      const invalidResults = mappedResults.filter(
        r => !r.image_url || !r.image_public_id
      );
      
      if (invalidResults.length > 0) {
        throw new Error(`${invalidResults.length} URL không upload thành công`);
      }

      return mappedResults;
    } catch (error: any) {
      console.error("Upload from URLs failed:", error);
      const errorMessage = error.response?.data?.message || error.message || "Upload từ URL thất bại";
      throw new Error(errorMessage);
    }
  },

  // ══════════════════════════════════════════════════════════════
  // 3. XÓA ẢNH từ Cloudinary
  // ══════════════════════════════════════════════════════════════
  
  /**
   * Xóa 1 ảnh từ Cloudinary
   * @param publicIdOrUrl - public_id hoặc full URL của ảnh
   */
  deleteImage: async (publicIdOrUrl: string): Promise<DeleteImageResponse> => {
    try {
      let publicId = publicIdOrUrl;
      
      if (publicIdOrUrl.includes('cloudinary.com')) {
        publicId = uploadService.extractPublicId(publicIdOrUrl);
      }

      if (!publicId) {
        throw new Error("Public ID không hợp lệ");
      }

      const response = await apiClient.post<any>("/upload/delete", {
        publicId: publicId,
      });

      const data = response?.data || response;
      
      return {
        success: data.success !== false,
        message: data.message || "Xóa ảnh thành công",
        result: data.result,
      };
    } catch (error: any) {
      console.error("Delete image error:", error);
      
      const errorMessage = error.response?.data?.message || error.message || "";
      
      if (errorMessage.includes("not found") || errorMessage.includes("404")) {
        return {
          success: true,
          message: "Ảnh không tồn tại hoặc đã bị xóa",
          result: "not_found",
        };
      }
      
      throw new Error(errorMessage || "Xóa ảnh thất bại");
    }
  },

  /**
   * Xóa nhiều ảnh cùng lúc
   * @param publicIds - Mảng public_id hoặc URLs
   */
  deleteImages: async (publicIds: string[]): Promise<DeleteImageResponse[]> => {
    if (!publicIds || publicIds.length === 0) {
      return [];
    }

    try {
      const deletePromises = publicIds.map(id => 
        uploadService.deleteImage(id).catch(error => ({
          success: false,
          message: error.message || "Xóa ảnh thất bại",
        }))
      );

      return await Promise.all(deletePromises);
    } catch (error: any) {
      console.error("Bulk delete failed:", error);
      throw new Error("Xóa nhiều ảnh thất bại");
    }
  },

  // ══════════════════════════════════════════════════════════════
  // 4. REPLACE IMAGE – Upload mới & Xóa ảnh cũ (TỰ ĐỘNG)
  // ══════════════════════════════════════════════════════════════
  
  /**
   * Replace một ảnh: Upload ảnh mới trước, nếu thành công thì xóa ảnh cũ
   * Dùng cho Brand, Category, Avatar (1 ảnh)
   * 
   * @param newImage - File hoặc URL của ảnh mới
   * @param oldPublicId - Public ID của ảnh cũ cần xóa (optional)
   * @param uploadType - Loại upload: 'brand' | 'category' | 'avatar'
   * @returns UploadImageResponse với URL và public_id mới
   * 
   * @example
   * // Upload từ file
   * const result = await uploadService.replaceImage(file, brand?.image_public_id, 'brand');
   * 
   * // Upload từ URL
   * const result = await uploadService.replaceImage('https://...', category?.image_public_id, 'category');
   */
  replaceImage: async (
    newImage: File | string,
    oldPublicId: string | null | undefined,
    uploadType: 'brand' | 'category' | 'avatar' | 'payment-method'
  ): Promise<UploadImageResponse> => {
    try {
      // 1. Upload ảnh mới trước
      let uploadResult: UploadImageResponse;
      
      if (typeof newImage === 'string') {
        // Upload từ URL
        switch (uploadType) {
          case 'brand':
            uploadResult = await uploadService.uploadBrandImageFromUrl(newImage);
            break;
          case 'category':
            uploadResult = await uploadService.uploadCategoryFromUrl(newImage);
            break;
          case 'avatar':
            throw new Error('Avatar không hỗ trợ upload từ URL');
          default:
            throw new Error(`Upload type không hợp lệ: ${uploadType}`);
        }
      } else {
        // Upload từ file
        switch (uploadType) {
          case 'brand':
            uploadResult = await uploadService.uploadBrandImage(newImage);
            break;
          case 'category':
            uploadResult = await uploadService.uploadCategoryImage(newImage);
            break;
          case 'avatar':
            uploadResult = await uploadService.uploadAvatar(newImage);
            break;
          case 'payment-method':
            uploadResult = await uploadService.uploadPaymentMethodImage(newImage);
            break;
          default:
            throw new Error(`Upload type không hợp lệ: ${uploadType}`);
        }
      }

      // 2. Nếu upload thành công VÀ có ảnh cũ → xóa ảnh cũ
      if (uploadResult.image_public_id && oldPublicId) {
        try {
          await uploadService.deleteImage(oldPublicId);
          console.log(`✅ Đã xóa ảnh cũ: ${oldPublicId}`);
        } catch (deleteError: any) {
          // Log warning nhưng KHÔNG fail operation
          // Vì ảnh mới đã upload thành công rồi
          console.warn(`⚠️ Không thể xóa ảnh cũ (${oldPublicId}):`, deleteError.message);
        }
      }

      return uploadResult;
    } catch (error: any) {
      console.error('Replace image error:', error);
      throw error;
    }
  },

  // ══════════════════════════════════════════════════════════════
  // 5. UTILITY METHODS
  // ══════════════════════════════════════════════════════════════
  
  /**
   * Extract public_id từ Cloudinary URL
   * Example:
   * Input: https://res.cloudinary.com/demo/image/upload/v1234/products/abc.jpg
   * Output: ecommerce/products/abc (bao gồm cả CLOUDINARY_FOLDER)
   */
  extractPublicId: (imageUrl: string): string => {
    try {
      if (!imageUrl || !imageUrl.includes('cloudinary.com')) {
        return '';
      }

      const parts = imageUrl.split('/');
      const uploadIndex = parts.indexOf('upload');
      
      if (uploadIndex === -1) {
        console.warn("URL không hợp lệ:", imageUrl);
        return '';
      }
      
      const pathParts = parts.slice(uploadIndex + 2);
      const fullPath = pathParts.join('/');
      
      const lastDotIndex = fullPath.lastIndexOf('.');
      const publicId = lastDotIndex > -1 
        ? fullPath.substring(0, lastDotIndex)
        : fullPath;
      
      return publicId;
    } catch (error) {
      console.error('Error extracting public_id:', error);
      return '';
    }
  },

  /**
   * Validate 1 file
   */
  validateFile: (file: File, maxSizeMB: number = 5): { valid: boolean; error?: string } => {
    const maxSize = maxSizeMB * 1024 * 1024;
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File "${file.name}" quá lớn (${(file.size / 1024 / 1024).toFixed(2)}MB > ${maxSizeMB}MB)`,
      };
    }

    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: `File "${file.name}" không đúng định dạng (chỉ chấp nhận JPG, PNG, WebP, GIF)`,
      };
    }

    return { valid: true };
  },

  /**
   * Validate nhiều files
   */
  validateFiles: (files: File[], maxSizeMB: number = 5): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    files.forEach(file => {
      const result = uploadService.validateFile(file, maxSizeMB);
      if (!result.valid && result.error) {
        errors.push(result.error);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
    };
  },

  // ══════════════════════════════════════════════════════════════
  // INTERNAL METHODS
  // ══════════════════════════════════════════════════════════════
  
  /**
   * Upload 1 ảnh (dùng cho avatar & category)
   * Field name: "file"
   * Response: Object
   */
  _uploadSingle: async (file: File, endpoint: string): Promise<UploadImageResponse> => {
    const validation = uploadService.validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await apiClient.post<any>(endpoint, formData);
      const data = response?.data || response;

      const imageUrl = data?.image_url || data?.imageUrl || data?.secure_url || data?.url;
      const publicId = data?.image_public_id || data?.publicId || data?.public_id;

      if (!imageUrl || !publicId) {
        console.error("Invalid response from server:", data);
        throw new Error("Upload thất bại – không nhận được URL ảnh từ server");
      }

      return {
        image_url: imageUrl,
        image_public_id: publicId,
        filename: data.filename || file.name,
        size: data.size || file.size,
      };
    } catch (error: any) {
      console.error("Upload single image failed:", error);
      const errorMessage = error.response?.data?.message || error.message || "Upload ảnh thất bại";
      throw new Error(errorMessage);
    }
  },
};