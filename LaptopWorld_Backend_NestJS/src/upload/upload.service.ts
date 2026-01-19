import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  UploadApiResponse,
  UploadApiErrorResponse,
} from 'cloudinary';
import sharp from 'sharp';
import axios from 'axios';

@Injectable()
export class UploadService {
  private readonly cloudinaryFolder: string;

  constructor(private readonly configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get('CLOUDINARY_API_SECRET'),
    });

    this.cloudinaryFolder =
      this.configService.get('CLOUDINARY_FOLDER') || 'ecommerce';
  }

  // ================================================================
  // UPLOAD METHODS
  // ================================================================

  async uploadProductImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'products', {
      transformation: [
        { width: 1000, height: 1000, crop: 'limit' }, // Giới hạn kích thước
        { quality: 'auto' }, // Tự động optimize quality
        { fetch_format: 'auto' }, // Tự động chọn format tốt nhất (WebP cho browser hỗ trợ)
      ],
    });
  }

  async uploadCategoryImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'categories', {
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  async uploadBrandImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'brands', {
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  async uploadAvatarImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'avatars', {
      transformation: [
        { width: 500, height: 500, crop: 'fill', gravity: 'face' }, // Crop theo khuôn mặt
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  /**
   * Upload product image from URL
   * Downloads image from external URL and uploads to Cloudinary
   */
  async uploadProductImageFromUrl(
    imageUrl: string,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!imageUrl || !imageUrl.trim()) {
      throw new BadRequestException('Image URL is required');
    }

    // Validate URL format
    try {
      new URL(imageUrl);
    } catch (error) {
      throw new BadRequestException('Invalid URL format');
    }

    return this.uploadFromUrl(imageUrl, 'products', {
      transformation: [
        { width: 1000, height: 1000, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  /**
   * Upload category image from URL
   */
  async uploadCategoryImageFromUrl(
    imageUrl: string,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!imageUrl || !imageUrl.trim()) {
      throw new BadRequestException('Image URL is required');
    }

    try {
      new URL(imageUrl);
    } catch (error) {
      throw new BadRequestException('Invalid URL format');
    }

    return this.uploadFromUrl(imageUrl, 'categories', {
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

 /**
   * Upload brand image from URL
   */
  async uploadBrandImageFromUrl(
    imageUrl: string,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!imageUrl || !imageUrl.trim()) {
      throw new BadRequestException('Image URL is required');
    }

    try {
      new URL(imageUrl);
    } catch (error) {
      throw new BadRequestException('Invalid URL format');
    }

    return this.uploadFromUrl(imageUrl, 'brands', {
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  // ================================================================
  // PAYMENT-METHOD METHODS
  // ================================================================
  /**
   * Upload payment method image
   */
  async uploadPaymentMethodImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'payment_methods', {
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  async uploadPaymentMethodImageFromUrl(
    imageUrl: string,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!imageUrl || !imageUrl.trim()) {
      throw new BadRequestException('Image URL is required');
    }

    try {
      new URL(imageUrl);
    } catch (error) {
      throw new BadRequestException('Invalid URL format');
    }

    return this.uploadFromUrl(imageUrl, 'payment_methods', {
      transformation: [
        { width: 500, height: 500, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }
  // ================================================================
  // LOGO METHODS
  // ================================================================

  async uploadLogoDesktopTabletImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'logo_desktop_tablet', {
      transformation: [
        { width: 1000, height: 1000, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  async uploadLogoMobileImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'logo_mobile', {
      transformation: [
        { width: 1000, height: 1000, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }

  async uploadLogoFooterImage(
    file: Express.Multer.File,
  ): Promise<{ image_url: string; image_public_id: string }> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.uploadToCloudinary(file, 'logo_footer', {
      transformation: [
        { width: 1000, height: 1000, crop: 'limit' },
        { quality: 'auto' },
        { fetch_format: 'auto' },
      ],
    });
  }
  

  async uploadFavicon(file: Express.Multer.File) {
    // Upload file gốc 512x512
    const uploadResult = await this.uploadToCloudinary(file, 'favicon', {
      transformation: { width: 512, height: 512, crop: 'limit' },
    });
  
    // Tạo nhiều version khác nhau (Cloudinary làm tự động)
    const baseUrl = uploadResult.image_url.replace('.png', '').replace('.jpg', '').replace('.webp', '');
  
    return {
      image_url: uploadResult.image_url,
      image_public_id: uploadResult.image_public_id,
      generated: {
        '16x16': `${baseUrl}?w=16&h=16`,
        '32x32': `${baseUrl}?w=32&h=32`,
        '180x180': `${baseUrl}?w=180&h=180`,
        '192x192': `${baseUrl}?w=192&h=192`,
        '512x512': `${baseUrl}?w=512&h=512`,
        'favicon.ico': `https://res.cloudinary.com/${this.configService.get('CLOUDINARY_CLOUD_NAME')}/image/upload/w_32,h_32,c_fill/${uploadResult.image_public_id}.ico`,
      }
    };
  }
  // ================================================================
  // DELETE METHODS
  // ================================================================

  /**
   * Xóa ảnh từ Cloudinary bằng public_id
   * @param publicId - Public ID của ảnh (vd: 'products/abc123')
   * @returns Result từ Cloudinary ('ok', 'not found', etc)
   */
  async deleteImage(publicId: string): Promise<string> {
    if (!publicId) {
      throw new BadRequestException('Public ID is required');
    }

    try {
      const result = await cloudinary.uploader.destroy(publicId);

      // Cloudinary trả về: { result: 'ok' } hoặc { result: 'not found' }
      if (result.result === 'not found') {
        console.warn(`Image not found: ${publicId}`);
        return 'not_found';
      }

      if (result.result === 'ok') {
        console.log(`Image deleted successfully: ${publicId}`);
        return 'ok';
      }

      // Các trường hợp khác
      console.warn(`Unexpected delete result for ${publicId}:`, result);
      return result.result || 'unknown';
    } catch (error) {
      console.error(`Failed to delete image ${publicId}:`, error);

      // Không throw error nếu ảnh không tồn tại
      if (
        error.message?.includes('not found') ||
        error.message?.includes('Not Found')
      ) {
        return 'not_found';
      }

      throw new BadRequestException(
        `Failed to delete image: ${error.message}`,
      );
    }
  }

  /**
   * Xóa nhiều ảnh cùng lúc
   * @param publicIds - Mảng các public IDs
   */
  async deleteMultipleImages(publicIds: string[]): Promise<any[]> {
    if (!publicIds || publicIds.length === 0) {
      return [];
    }

    const deletePromises = publicIds.map((id) =>
      this.deleteImage(id).catch((error) => {
        console.error(`Error deleting ${id}:`, error);
        return { error: error.message };
      }),
    );

    return await Promise.all(deletePromises);
  }

  // ================================================================
  // UTILITY METHODS
  // ================================================================

  /**
   * Extract public_id từ Cloudinary URL
   * @param imageUrl - Full URL của ảnh
   * @returns public_id
   *
   * Example:
   * Input: https://res.cloudinary.com/demo/image/upload/v1234/products/abc.jpg
   * Output: products/abc
   */
  extractPublicIdFromUrl(imageUrl: string): string {
    try {
      if (!imageUrl || !imageUrl.includes('cloudinary.com')) {
        return '';
      }

      // URL format: https://res.cloudinary.com/{cloud_name}/image/upload/v{version}/{folder}/{public_id}.{format}
      const parts = imageUrl.split('/');
      const uploadIndex = parts.indexOf('upload');

      if (uploadIndex === -1) {
        console.warn('Invalid Cloudinary URL:', imageUrl);
        return '';
      }

      // Lấy phần sau "upload/v{version}/"
      const pathParts = parts.slice(uploadIndex + 2); // skip 'upload' và version
      const fullPath = pathParts.join('/');

      // Bỏ extension (.jpg, .png, etc)
      const lastDotIndex = fullPath.lastIndexOf('.');
      if (lastDotIndex === -1) {
        return fullPath;
      }

      const publicId = fullPath.substring(0, lastDotIndex);
      return publicId;
    } catch (error) {
      console.error('Error extracting public_id:', error);
      return '';
    }
  }

  // ================================================================
  // PRIVATE METHODS
  // ================================================================

  /**
   * Validate image dimensions
   */
  private async validateImageDimensions(
    file: Express.Multer.File,
  ): Promise<void> {
    try {
      const metadata = await sharp(file.buffer).metadata();
      const { width, height } = metadata;

      if (!width || !height) {
        throw new BadRequestException('Unable to read image dimensions');
      }

      // Minimum dimensions: 100x100 pixels
      const MIN_DIMENSION = 100;
      // Maximum dimensions: 5000x5000 pixels
      const MAX_DIMENSION = 5000;

      if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
        throw new BadRequestException(
          `Image dimensions must be at least ${MIN_DIMENSION}x${MIN_DIMENSION} pixels. Current: ${width}x${height}`,
        );
      }

      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        throw new BadRequestException(
          `Image dimensions must not exceed ${MAX_DIMENSION}x${MAX_DIMENSION} pixels. Current: ${width}x${height}`,
        );
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to validate image dimensions');
    }
  }

  /**
   * Upload file to Cloudinary
   */
  private async uploadToCloudinary(
    file: Express.Multer.File,
    folder: string,
    options?: any,
  ): Promise<{ image_url: string; image_public_id: string }> {
    // Validate image dimensions before uploading
    await this.validateImageDimensions(file);

    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          folder: `${this.cloudinaryFolder}/${folder}`,
          resource_type: 'auto',
          ...options, // Merge custom options (transformations, etc)
        },
        (
          error: UploadApiErrorResponse | undefined,
          result?: UploadApiResponse,
        ) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            reject(new BadRequestException(`Upload failed: ${error.message}`));
          } else if (result) {
            resolve({
              image_url: result.secure_url,
              image_public_id: result.public_id,
            });
          } else {
            reject(
              new BadRequestException('Upload failed: No result returned'),
            );
          }
        },
      );

      upload.end(file.buffer);
    });
  }

  /**
   * Download image from URL and upload to Cloudinary
   */
  private async uploadFromUrl(
    imageUrl: string,
    folder: string,
    options?: any,
  ): Promise<{ image_url: string; image_public_id: string }> {
    try {
      // Parse URL to get origin for headers
      let urlOrigin = '';
      try {
        const parsedUrl = new URL(imageUrl);
        urlOrigin = parsedUrl.origin;
      } catch (error) {
        // If URL parsing fails, use empty origin
        urlOrigin = '';
      }

      // Download image from URL with proper headers to avoid 403 errors
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000, // 30 seconds timeout
        maxContentLength: 10 * 1024 * 1024, // 10MB max
        validateStatus: (status) => status === 200,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          ...(urlOrigin && { 'Referer': urlOrigin }),
          ...(urlOrigin && { 'Origin': urlOrigin }),
        },
      });

      // Check content type
      const contentType = response.headers['content-type'] || '';
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      
      if (!allowedTypes.some(type => contentType.includes(type))) {
        throw new BadRequestException(
          `Invalid image type. Allowed types: JPEG, PNG, WebP, GIF. Got: ${contentType}`
        );
      }

      // Check file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (response.data.length > maxSize) {
        throw new BadRequestException(
          `Image size exceeds maximum allowed size of ${maxSize / 1024 / 1024}MB`
        );
      }

      // Convert to buffer and validate dimensions
      const buffer = Buffer.from(response.data);
      const metadata = await sharp(buffer).metadata();
      const { width, height, format } = metadata;

      if (!width || !height) {
        throw new BadRequestException('Unable to read image dimensions');
      }

      // Validate dimensions
      const MIN_DIMENSION = 100;
      const MAX_DIMENSION = 5000;

      if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
        throw new BadRequestException(
          `Image dimensions must be at least ${MIN_DIMENSION}x${MIN_DIMENSION} pixels. Current: ${width}x${height}`
        );
      }

      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        throw new BadRequestException(
          `Image dimensions must not exceed ${MAX_DIMENSION}x${MAX_DIMENSION} pixels. Current: ${width}x${height}`
        );
      }

      // Create a file-like object for uploadToCloudinary
      const file: Express.Multer.File = {
        buffer: buffer,
        fieldname: 'image',
        originalname: `image.${format || 'jpg'}`,
        encoding: '7bit',
        mimetype: contentType,
        size: buffer.length,
        destination: '',
        filename: '',
        path: '',
        stream: null as any,
      };

      // Upload to Cloudinary
      return this.uploadToCloudinary(file, folder, options);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        throw new BadRequestException('Request timeout: Unable to download image from URL');
      }
      
      if (error.response?.status === 403) {
        throw new BadRequestException(
          'Access denied (403): The server is blocking the request. The image URL may require authentication or have restrictions.'
        );
      }
      
      if (error.response?.status === 404) {
        throw new BadRequestException('Image not found at the provided URL');
      }
      
      if (error.response?.status) {
        throw new BadRequestException(
          `Failed to download image from URL: HTTP ${error.response.status} - ${error.message || 'Unknown error'}`
        );
      }
      
      throw new BadRequestException(
        `Failed to download image from URL: ${error.message || 'Unknown error'}`
      );
    }
  }

  // ================================================================
  // OPTIONAL: CLOUDINARY INFO
  // ================================================================

  /**
   * Lấy thông tin về ảnh từ Cloudinary
   */
  async getImageInfo(publicId: string): Promise<any> {
    try {
      const result = await cloudinary.api.resource(publicId);
      return result;
    } catch (error) {
      console.error('Error getting image info:', error);
      throw new BadRequestException(
        `Failed to get image info: ${error.message}`,
      );
    }
  }

  /**
   * List tất cả ảnh trong một folder
   */
  async listImagesInFolder(folder: string): Promise<any> {
    try {
      const result = await cloudinary.api.resources({
        type: 'upload',
        prefix: `${this.cloudinaryFolder}/${folder}`,
        max_results: 500,
      });
      return result.resources;
    } catch (error) {
      console.error('Error listing images:', error);
      throw new BadRequestException(
        `Failed to list images: ${error.message}`,
      );
    }
  }
}