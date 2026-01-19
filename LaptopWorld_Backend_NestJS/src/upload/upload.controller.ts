import {
    Controller,
    Post,
    Body,
    UseInterceptors,
    UploadedFile,
    UploadedFiles,
    BadRequestException,
    UseGuards,
  } from '@nestjs/common';
  import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
  import { ApiBearerAuth, ApiTags, ApiConsumes, ApiBody } from '@nestjs/swagger';
  import { UploadService } from './upload.service';
  import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
  import { RolesGuard } from '../common/guards/roles.guard';
  import { Roles } from '../common/decorators/roles.decorator';
  import { UserRole } from '../common/enums/user-role.enum';
  import { memoryStorage } from 'multer';
  
  const ALLOWED_FORMATS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const MAX_FILES = 10; // Tối đa 10 ảnh cùng lúc
  
  @ApiTags('upload')
  @Controller('upload')
  export class UploadController {
    constructor(private readonly uploadService: UploadService) {}
  
    // ================================================================
    // PRODUCT IMAGES - CHỈ CẦN 1 ENDPOINT DUY NHẤT!
    // Xử lý cả upload 1 ảnh VÀ nhiều ảnh
    // ================================================================
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post('product-images')
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(
      FilesInterceptor('files', MAX_FILES, {
        storage: memoryStorage(),
        fileFilter: (req, file, cb) => {
          if (!ALLOWED_FORMATS.includes(file.mimetype)) {
            return cb(
              new BadRequestException(
                'Only image files (JPEG, PNG, WebP, GIF) are allowed',
              ),
              false,
            );
          }
          cb(null, true);
        },
        limits: { fileSize: MAX_FILE_SIZE },
      }),
    )
    async uploadProductImages(@UploadedFiles() files: Express.Multer.File[]) {
      if (!files || files.length === 0) {
        throw new BadRequestException('No files uploaded');
      }
  
      if (files.length > MAX_FILES) {
        throw new BadRequestException(`Maximum ${MAX_FILES} files allowed`);
      }
  
      try {
        // Upload tất cả ảnh song song
        const uploadPromises = files.map((file) =>
          this.uploadService.uploadProductImage(file),
        );
  
        const results = await Promise.all(uploadPromises);
  
        // ✅ QUAN TRỌNG: Luôn trả về ARRAY, ngay cả khi chỉ có 1 ảnh
        return results.map((result, index) => ({
          image_url: result.image_url,
          image_public_id: result.image_public_id,
          filename: files[index].originalname,
          size: files[index].size,
        }));
      } catch (error) {
        console.error('Upload error:', error);
        throw new BadRequestException(
          error.message || 'Failed to upload images',
        );
      }
    }
  
    // ================================================================
    // CATEGORY IMAGE - 1 ảnh duy nhất
    // ================================================================
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post('category-image')
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(
      FileInterceptor('file', {
        storage: memoryStorage(),
        fileFilter: (req, file, cb) => {
          if (!ALLOWED_FORMATS.includes(file.mimetype)) {
            return cb(
              new BadRequestException(
                'Only image files (JPEG, PNG, WebP, GIF) are allowed',
              ),
              false,
            );
          }
          cb(null, true);
        },
        limits: { fileSize: MAX_FILE_SIZE },
      }),
    )
    async uploadCategoryImage(@UploadedFile() file: Express.Multer.File) {
      if (!file) {
        throw new BadRequestException('No file uploaded');
      }
  
      const { image_url, image_public_id } =
        await this.uploadService.uploadCategoryImage(file);
  
      // ✅ Trả về OBJECT (không phải array) vì category chỉ có 1 ảnh
      return {
        image_url,
        image_public_id,
        filename: file.originalname,
        size: file.size,
      };
    }
  
    // ================================================================
    // BRANDIMAGE - 1 ảnh duy nhất
    // ================================================================
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post('brand-image')
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(
      FileInterceptor('file', {
        storage: memoryStorage(),
        fileFilter: (req, file, cb) => {
          if (!ALLOWED_FORMATS.includes(file.mimetype)) {
            return cb(
              new BadRequestException(
                'Only image files (JPEG, PNG, WebP, GIF) are allowed',
              ),
              false,
            );
          }
          cb(null, true);
        },
        limits: { fileSize: MAX_FILE_SIZE },
      }),
    )
    async uploadBrandImage(@UploadedFile() file: Express.Multer.File) {
      if (!file) {
        throw new BadRequestException('No file uploaded');
      }
      
    const { image_url, image_public_id } =
        await this.uploadService.uploadBrandImage(file);
  
      return {
        image_url,
        image_public_id,
        filename: file.originalname,
        size: file.size,
      };
    }


    
    // ================================================================
    // AVATAR - 1 ảnh duy nhất
    // ================================================================
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Post('avatar')
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(
      FileInterceptor('file', {
        storage: memoryStorage(),
        fileFilter: (req, file, cb) => {
          if (!ALLOWED_FORMATS.includes(file.mimetype)) {
            return cb(
              new BadRequestException(
                'Only image files (JPEG, PNG, WebP, GIF) are allowed',
              ),
              false,
            );
          }
          cb(null, true);
        },
        limits: { fileSize: MAX_FILE_SIZE },
      }),
    )
    async uploadAvatar(@UploadedFile() file: Express.Multer.File) {
      if (!file) {
        throw new BadRequestException('No file uploaded');
      }
  
      const { image_url, image_public_id } =
        await this.uploadService.uploadAvatarImage(file);
  
      // ✅ Trả về OBJECT vì avatar chỉ có 1 ảnh
      return {
        image_url,
        image_public_id,
        filename: file.originalname,
        size: file.size,
      };
    }
      
    // ================================================================
    // PAYMENT-METHOD - 1 ảnh duy nhất
    // ================================================================
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post('payment-method-image')
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(
      FileInterceptor('file', {
        storage: memoryStorage(),
        fileFilter: (req, file, cb) => {
          if (!ALLOWED_FORMATS.includes(file.mimetype)) {
            return cb(
              new BadRequestException(
                'Only image files (JPEG, PNG, WebP, GIF) are allowed',
              ),
              false,
            );
          }
          cb(null, true);
        },
        limits: { fileSize: MAX_FILE_SIZE },
      }),
    )
    async uploadPaymentMethodImage(@UploadedFile() file: Express.Multer.File) {
      if (!file) {
        throw new BadRequestException('No file uploaded');
      }

      const { image_url, image_public_id } =
        await this.uploadService.uploadPaymentMethodImage(file);

      return {
        image_url,
        image_public_id,
        filename: file.originalname,
        size: file.size,
      };
    }
      

    // ================================================================
    // XÓA 1 ẢNH
    // ================================================================
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Post('delete')
    async deleteImage(@Body('publicId') publicId: string) {
      if (!publicId) {
        throw new BadRequestException('Public ID is required');
      }
  
      try {
        const result = await this.uploadService.deleteImage(publicId);
  
        return {
          success: true,
          message: 'Image deleted successfully',
          result: result,
        };
      } catch (error) {
        console.error('Delete image error:', error);
  
        if (
          error.message?.includes('not found') ||
          error.message?.includes('Not Found')
        ) {
          return {
            success: true,
            message: 'Image not found or already deleted',
            result: 'not_found',
          };
        }
  
        throw new BadRequestException(
          error.message || 'Failed to delete image',
        );
      }
    }
  
    // ================================================================
    // XÓA NHIỀU ẢNH
    // ================================================================
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @Post('delete-multiple')
    async deleteMultipleImages(@Body('publicIds') publicIds: string[]) {
      if (!publicIds || publicIds.length === 0) {
        throw new BadRequestException('publicIds array is required');
      }
  
      try {
        const results = await Promise.allSettled(
          publicIds.map((id) => this.uploadService.deleteImage(id)),
        );
  
        const response = results.map((result, index) => ({
          publicId: publicIds[index],
          success: result.status === 'fulfilled',
          error:
            result.status === 'rejected'
              ? result.reason?.message || 'Unknown error'
              : null,
        }));
  
        const successCount = response.filter((r) => r.success).length;
  
        return {
          success: true,
          message: `Deleted ${successCount}/${publicIds.length} images`,
          results: response,
        };
      } catch (error) {
        throw new BadRequestException(
          error.message || 'Failed to delete images',
        );
      }
    }

    // ================================================================
  // ================================================================
// UPLOAD PRODUCT IMAGES FROM URL(S) - XỬ LÝ CẢ 1 VÀ NHIỀU URLs
// ================================================================
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('product-images-from-urls')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        imageUrls: {
          oneOf: [
            { type: 'string' },
            { 
              type: 'array',
              items: { type: 'string' }
            }
          ],
          description: 'Single URL or array of URLs',
          example: [
            'https://example.com/image1.jpg',
            'https://example.com/image2.jpg'
          ],
        },
      },
      required: ['imageUrls'],
    },
  })
  async uploadProductImagesFromUrls(
    @Body('imageUrls') imageUrls: string | string[]
  ) {
    // ✅ Normalize input - luôn chuyển thành array
    const urls = Array.isArray(imageUrls) ? imageUrls : [imageUrls];

    if (urls.length === 0) {
      throw new BadRequestException('At least one image URL is required');
    }

    if (urls.length > MAX_FILES) {
      throw new BadRequestException(`Maximum ${MAX_FILES} URLs allowed`);
    }

    // Validate tất cả URLs trước khi upload
    urls.forEach(url => {
      if (!url || !url.trim()) {
        throw new BadRequestException('Empty URL is not allowed');
      }
    });

  try {
    // Upload tất cả URLs song song
    const uploadPromises = urls.map((url) =>
      this.uploadService.uploadProductImageFromUrl(url.trim()),
    );

    const results = await Promise.all(uploadPromises);

    // ✅ LUÔN trả về ARRAY - nhất quán với /product-images
    return results.map((result, index) => ({
      image_url: result.image_url,
      image_public_id: result.image_public_id,
      source_url: urls[index],
    }));
  } catch (error) {
    console.error('Upload from URLs error:', error);
    throw new BadRequestException(
      error.message || 'Failed to upload images from URLs',
    );
  }
}

// ================================================================
// UPLOAD CATEGORY IMAGE FROM URL - 1 ẢNH DUY NHẤT
// ================================================================
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('category-image-from-url')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        imageUrl: {
          type: 'string',
          description: 'URL of the image to upload',
          example: 'https://example.com/category-image.jpg',
        },
      },
      required: ['imageUrl'],
    },
  })
  async uploadCategoryImageFromUrl(@Body('imageUrl') imageUrl: string) {
    if (!imageUrl || !imageUrl.trim()) {
      throw new BadRequestException('imageUrl is required');
    }

  try {
    const result = await this.uploadService.uploadCategoryImageFromUrl(imageUrl);
    
    // ✅ Category chỉ 1 ảnh - trả về OBJECT (không phải array)
    return {
      image_url: result.image_url,
      image_public_id: result.image_public_id,
      source_url: imageUrl,
    };
  } catch (error) {
    console.error('Upload from URL error:', error);
    throw new BadRequestException(
      error.message || 'Failed to upload image from URL',
    );
  }
  }
  // ================================================================
// UPLOAD BRAND  IMAGE FROM URL - 1 ẢNH DUY NHẤT
// ================================================================
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Post('brand-image-from-url')
@ApiBody({
  schema: {
    type: 'object',
    properties: {
      imageUrl: {
        type: 'string',
        description: 'URL of the image to upload',
        example: 'https://example.com/brand-image.jpg',
      },
    },
    required: ['imageUrl'],
  },
})

async uploadBrandImageFromUrl(@Body('imageUrl') imageUrl: string) {
  if (!imageUrl || !imageUrl.trim()) {
    throw new BadRequestException('imageUrl is required');
  }

  try {
    const { image_url, image_public_id } =
      await this.uploadService.uploadBrandImageFromUrl(imageUrl);

    // ✅ Brand chỉ 1 ảnh - trả về OBJECT (không phải array)
    return {
      image_url,
      image_public_id,
      source_url: imageUrl,
    };
  } catch (error) {
    console.error('Upload from URL error:', error);
    throw new BadRequestException(
      error.message || 'Failed to upload image from URL',
    );
  }
}

// ================================================================
// UPLOAD PAYMENT-METHOD IMAGE FROM URL - 1 ẢNH DUY NHẤT
// ================================================================
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Post('payment-method-image-from-url')
@ApiBody({
  schema: {
      type: 'object',
      properties: {
        imageUrl: {
          type: 'string',
          description: 'URL of the image to upload',
          example: 'https://example.com/payment-method-image.jpg',
        },
      },
      required: ['imageUrl'],
    },
  })
  async uploadPaymentMethodImageFromUrl(@Body('imageUrl') imageUrl: string) {
    if (!imageUrl || !imageUrl.trim()) {
      throw new BadRequestException('imageUrl is required');
    }

  try {
    const { image_url, image_public_id } =
      await this.uploadService.uploadPaymentMethodImageFromUrl(imageUrl);

    return {
      image_url,
      image_public_id,
      source_url: imageUrl,
    };
  } catch (error) {
    console.error('Upload from URL error:', error);
    throw new BadRequestException(
      error.message || 'Failed to upload image from URL',
    );
  }
  }

  // STORE LOGOS - 1 ảnh cho từng loại
  // ================================================================
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('store-logo/desktop-tablet')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        if (!ALLOWED_FORMATS.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              'Only image files (JPEG, PNG, WebP, GIF) are allowed',
            ),
            false,
          );
        }
        cb(null, true);
      },
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async uploadStoreLogoDesktopTablet(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const { image_url, image_public_id } =
      await this.uploadService.uploadLogoDesktopTabletImage(file);

    return {
      image_url,
      image_public_id,
      filename: file.originalname,
      size: file.size,
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('store-logo/mobile')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        if (!ALLOWED_FORMATS.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              'Only image files (JPEG, PNG, WebP, GIF) are allowed',
            ),
            false,
          );
        }
        cb(null, true);
      },
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async uploadStoreLogoMobile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const { image_url, image_public_id } =
      await this.uploadService.uploadLogoMobileImage(file);

    return {
      image_url,
      image_public_id,
      filename: file.originalname,
      size: file.size,
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('store-logo/footer')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        if (!ALLOWED_FORMATS.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              'Only image files (JPEG, PNG, WebP, GIF) are allowed',
            ),
            false,
          );
        }
        cb(null, true);
      },
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async uploadStoreLogoFooter(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const { image_url, image_public_id } =
      await this.uploadService.uploadLogoFooterImage(file);

    return {
      image_url,
      image_public_id,
      filename: file.originalname,
      size: file.size,
    };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('store-logo/favicon')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype)) {
          return cb(new BadRequestException('Only PNG/JPEG/WebP allowed for favicon'), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    }),
  )
  async uploadFavicon(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
  
    const result = await this.uploadService.uploadFavicon(file);
  
    return {
      image_url: result.image_url,        // PNG 512x512 gốc
      image_public_id: result.image_public_id,
      message: 'Favicon uploaded! Multi-size files generated automatically',
    };
  }
  
}


