/**
 * TypeScript types based on backend API DTOs
 * Updated for Flash Sale Module v1.1
 */

// ==================== Authentication Types ====================

export interface RegisterDto {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponseDto {
  user: {
    user_id: number;
    full_name: string;
    email: string;
    phone?: string;
    avatar_url?: string;
    role: 'user' | 'admin';
    is_email_verified?: boolean;
    // Legacy support
    is_verified?: boolean;
    created_at: string;
  };
  access_token: string;
  refresh_token: string;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  email: string;
  otp: string;
  new_password: string;
}

export interface RefreshTokenDto {
  refresh_token: string;
}

// ==================== Product Types ====================

export interface ProductImage {
  image_id: number;
  image_url: string;
  image_public_id: string;
  product_id: number;
  is_primary: boolean;
}

export interface ProductResponseDto {
  product_id: number;
  product_name: string;
  slug: string;
  sku: string;
  original_price: number ;
  selling_price: number ;
  stock_quantity: number;
  reserved_quantity?: number;
  available_quantity?: number; // Số lượng có sẵn (nếu = 0 thì hết hàng)
  short_description?: string;
  full_description?: string;
  specifications?: Record<string, any>;
  is_featured: boolean;
  is_active: boolean;
  brand?: {
    brand_id: number;
    brand_name: string;
    logo_url?: string;
  };
  category: {
    category_id: number;
    name: string;
  };
  is_flash_sale: boolean;
  flash_sale_price?: number;
  flash_sale_id?: number;
  images: ProductImage[];
  reviews?: ReviewResponseDto[];
  sold_count: number;
  view_count: number;
  rating?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateProductDto {
  product_name: string;
  slug: string;
  sku: string;
  brand_id?: number;
  category_id: number;
  original_price: number;
  selling_price: number;
  stock_quantity?: number;
  short_description?: string;
  full_description?: string;
  specifications?: Record<string, any>;
  is_featured?: boolean;
  is_active?: boolean;
}

export interface UpdateProductDto {
  product_name?: string;
  slug?: string;
  sku?: string;
  brand_id?: number;
  category_id?: number;
  original_price?: number;
  selling_price?: number;
  stock_quantity?: number;
  short_description?: string;
  full_description?: string;
  specifications?: Record<string, any>;
  is_featured?: boolean;
  is_active?: boolean;
}

export interface FilterProductsDto {
  category_id?: number;
  brand_ids?: number[];
  min_price?: number;
  max_price?: number;
  is_featured?: boolean;
  search?: string;
  sort_by?: 'created_at' | 'popularity' | 'price';
  sort_order?: 'asc' | 'desc';
}

export interface PaginationQueryDto {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: any;
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ==================== Category Types ====================

export interface CategoryFilterDto {
  keyword?: string;
  is_active?: boolean;
  parent_id?: number;
}

export interface CategoryWithBrandsResponseDto {
  category_id: number;
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
  parent_id?: number;
  children?: CategoryWithBrandsResponseDto[];
  brands?: {
    brand_id: number;
    brand_name: string;
    slug: string;
    image_url?: string;
    image_public_id?: string;
  }[];
  products?: PaginatedResponse<ProductResponseDto>;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryResponseDto {
  category_id: number;
  name: string;
  description?: string;
  parent_id?: number;
  children?: CategoryResponseDto[];
  slug: string;
  is_active: boolean;
  image_url?: string;
  image_public_id?: string;
  brands?: {
    brand_id: number;
    brand_name: string;
    slug: string;
    image_url?: string;
    image_public_id?: string;
  }[];
  products?: PaginatedResponse<ProductResponseDto>;
  product_count: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryDto {
  name: string;
  description?: string;
  parent_id?: number;
  brand_ids?: number[];
  image_url?: string;
  image_public_id?: string;
}

export interface UpdateCategoryDto {
  name?: string;
  description?: string;
  parent_id?: number;
  brand_ids?: number[];
  img_url?: string;
  image_public_id?: string;
  old_img_url?: string;
  old_image_public_id?: string;
}

// ==================== Brand Types ====================

export interface BrandResponseDto {
  brand_id: number;
  brand_name: string;
  slug: string;
  description?: string;
  is_active: boolean;
  categories?: {
    category_id: number;
    name: string;
    slug: string;
    description?: string;
    parent_id?: number | null;
    is_active?: boolean;
    image_url?: string;
    image_public_id?: string;
    createdAt?: string;
    updatedAt?: string;
  }[];
  products?: ProductResponseDto[];
  created_at: string;
  updated_at: string;
  image_url?: string;
  image_public_id?: string;
}

export interface CreateBrandDto {
  brand_name: string;
  slug: string;
  description?: string;
  is_active: boolean;
  image_url?: string;
  image_public_id?: string;
}

export interface UpdateBrandDto {
  brand_name?: string;
  slug?: string;
  description?: string;
  is_active: boolean;
  image_url?: string;
  image_public_id?: string;
  old_image_url?: string;
  old_image_public_id?: string;
}

// ==================== Cart Types ====================

export interface CartItemResponseDto {
  cart_item_id: number;
  product: ProductResponseDto;
  quantity: number;
}

export interface CartResponseDto {
  cart_id: number;
  user_id: number;
  items: CartItemResponseDto[];
  total_items: number;
  total_price: number;
}

export interface AddCartItemDto {
  product_id: number;
  quantity: number;
}

export interface UpdateCartItemDto {
  quantity: number;
}

// ==================== Order Types ====================

export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
export type PaymentMethod = 'COD' | 'MOMO' | 'VNPAY' | 'CASH' | 'BANK_TRANSFER';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

export interface OrderItemDto {
  order_item_id?: number;
  product_id?: number; // For backward compatibility
  product_name?: string; // For backward compatibility
  quantity: number;
  unitPrice: number | string;
  sku?: string; // For backward compatibility
  images?: ProductImage[]; // For backward compatibility
  product?: {
    product_id: number;
    product_name: string;
    slug?: string;
    sku: string;
    images?: ProductImage[];
    main_image?: string;
    selling_price?: number | string;
    [key: string]: any; // Allow other product fields
  };
}

export interface OrderResponseDto {
  order_id: number;
  user_id: number;
  order_code: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  total_amount: number | string;
  shipping_address: string;
  recipient_name: string;
  cancel_reason: string | null;
  phone: string;
  note: string | null;
  items: OrderItemDto[];
  invoice?: InvoiceResponseDto;
  payment?: {
    id: string;
    status: string;
    method: string;
    amount: number | string;
    transactionId?: string | null;
    created_at?: string;
    updated_at?: string;
  };
  // Flash Sale orders tracking đã được loại bỏ trong v2.0.0
  created_at: string;
  updated_at: string;
}

export interface CreateOrderDto {
  recipient_name: string;
  shipping_address: string;
  note: string;
  payment_method: PaymentMethod;
  phone: string | null;
  coupon_code?: string;
  // Flash Sale được tự động áp dụng khi đặt hàng, không cần truyền flash_sale_id
  // NOTE: phone_number không cần nữa - backend tự lấy từ user.phone
}

export interface UpdateOrderStatusDto {
  status: OrderStatus;
  notes?: string;
}

// ==================== Address Types ====================

export interface AddressResponseDto {
  address_id: number;
  recipient_name: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detail_address: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateAddressDto {
  recipient_name: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detail_address: string;
  is_default?: boolean;
}

export interface UpdateAddressDto {
  recipient_name?: string;
  phone?: string;
  province?: string;
  district?: string;
  ward?: string;
  detail_address?: string;
  is_default?: boolean;
}

// ==================== Review Types ====================

export interface ReviewUserDto {
  user_id: number;
  full_name: string;
  avatar_url?: string | null;
}

export interface ReviewResponseDto {
  review_id: number;
  user_id: number;
  product_id: number;
  order_id: number;
  rating: number;
  comment: string;
  is_visible: boolean;
  approved_manually: boolean;
  flagged: boolean;
  flag_reason?: string | null;
  flagged_at?: string | null;
  deleted_by?: number | null;
  deleted_reason?: string | null;
  deleted_at?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: ReviewUserDto;
  product?: {
    product_id: number;
    name?: string;
    product_name?: string;
    slug?: string;
  };
}

export interface CreateReviewDto {
  product_id: number;
  order_id: number;
  rating: number;
  comment: string;
}

export interface UpdateReviewDto {
  order_id?: number;
  product_id?: number;
  rating?: number;
  comment?: string;
}

export interface ProductReviewsResponseDto {
  items: ReviewResponseDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  averageRating?: number;
  ratingDistribution?: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export interface FlaggedReviewsResponseDto {
  success?: boolean;
  data?: {
    items: ReviewResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ==================== Wishlist Types ====================

export interface WishlistItemResponseDto {
  wishlist_id: number;
  product: {
    product_id: number;
    product_name: string;
    selling_price: number;
    images: ProductImage[];
    brand?: {
      brand_id: number;
      brand_name: string;
    };
  };
  added_at: string;
}

// ==================== Notification Types ====================

export type NotificationType = 'order' | 'payment' | 'review' | 'promotion' | 'system';

export interface NotificationResponseDto {
  notification_id: number;
  title: string;
  message: string;
  type: NotificationType;
  reference_id?: number;
  link_url?: string;
  is_read: boolean;
  created_at: string;
  read_at?: string;
}

// API Response structure from backend (nested structure)
export interface NotificationsApiResponse {
  success: boolean;
  timestamp?: string;
  data: {
    success: boolean;
    data: NotificationResponseDto[];
    meta: {
      page: number;
      limit: number;
      total: number;
      unread_count: number;
    };
  };
}

// Legacy interface for backward compatibility
export interface NotificationsListResponseDto {
  items: NotificationResponseDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unread_count: number;
}

// Unread count API response
export interface UnreadCountApiResponse {
  success: boolean;
  data: {
    unread_count: number;
  };
}

// ==================== Payment Types ====================

export interface ProcessPaymentDto {
  payment_method: PaymentMethod;
  card_token?: string;
  amount: number;
}

export interface PaymentResponseDto {
  id: string;
  order_id: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdatePaymentStatusDto {
  status: PaymentStatus;
  transaction_id?: string;
}

// ==================== Payment Method Management Types ====================

export interface PaymentMethodResponseDto {
  payment_method_id: number;
  name: string;
  code: string; // COD, MOMO, VNPAY, etc.
  description?: string;
  icon_url?: string;
  icon_public_id?: string;
  is_active: boolean;
  display_order: number;
  config?: Record<string, any>; // Additional configuration (API keys, etc.)
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentMethodDto {
  name: string;
  code: string;
  description?: string;
  icon_url?: string;
  icon_public_id?: string;
  is_active?: boolean;
  display_order?: number;
  config?: Record<string, any>;
}

export interface UpdatePaymentMethodDto {
  name?: string;
  code?: string;
  description?: string;
  icon_url?: string;
  icon_public_id?: string;
  is_active?: boolean;
  display_order?: number;
  config?: Record<string, any>;
}

// ==================== Flash Sale Types (v1.1) ====================

/**
 * Flash Sale Status
 * - UPCOMING: Chưa bắt đầu
 * - ONGOING: Đang diễn ra
 * - ENDED: Đã kết thúc
 * - CANCELLED: Đã hủy
 */
export type FlashSaleStatus = 'UPCOMING' | 'ONGOING' | 'ENDED' | 'CANCELLED';

/**
 * Flash Sale Order Status
 * - ACTIVE: Đơn hàng đang hoạt động
 * - CANCELLED: Đã hủy
 * - REFUNDED: Đã hoàn tiền
 */
export type FlashSaleOrderStatus = 'ACTIVE' | 'CANCELLED' | 'REFUNDED';

/**
 * Flash Sale Product DTO
 * Dùng để thêm/update sản phẩm trong Flash Sale
 * v2.0.0 - Simplified: Chỉ cần giá Flash Sale, không giới hạn số lượng
 */
export interface FlashSaleProductDto {
  product_id: number;
  flash_sale_price: number; // Giá Flash Sale (phải < original_price)
}

/**
 * Flash Sale Product Response
 * Thông tin sản phẩm trong Flash Sale
 * v2.0.0 - Simplified: Không còn quantity_limit, quantity_sold, max_per_customer
 */
export interface FlashSaleProductResponseDto {
  flash_sale_product_id: number;
  flash_sale_id: number;
  product_id: number;
  flash_sale_price: number;

  // Product info
  product: {
    product_id: number;
    product_name: string;
    selling_price: number;
    images?: ProductImage[];
    brand?: {
      brand_id: number;
      brand_name: string;
    };
    category?: {
      category_id: number;
      name: string;
    };
  };

  created_at: string;
  updated_at: string;
}

/**
 * Flash Sale Response
 * Thông tin Flash Sale campaign
 */
export interface FlashSaleResponseDto {
  data: any;
  flash_sale_id: number;
  name: string;
  description?: string;
  start_time: string; // ISO 8601
  end_time: string; // ISO 8601
  status: FlashSaleStatus;
  is_active: boolean;

  // Products (optional - depends on endpoint)
  flashSaleProducts?: FlashSaleProductResponseDto[];

  created_at: string;
  updated_at: string;
  created_by?: number; // Admin user ID
}

/**
 * Create Flash Sale DTO
 * POST /admin/flash-sales
 */
export interface CreateFlashSaleDto {
  name: string; // Tên campaign
  description?: string; // Mô tả
  start_time: string; // ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)
  end_time: string; // ISO 8601 format
}

/**
 * Update Flash Sale DTO
 * PATCH /admin/flash-sales/:flash_sale_id
 */
export interface UpdateFlashSaleDto {
  name?: string;
  description?: string;
  start_time?: string;
  end_time?: string;
  status?: FlashSaleStatus; // Admin có thể set CANCELLED
}

/**
 * Add Product to Flash Sale DTO
 * POST /admin/flash-sales/:flash_sale_id/products
 * v2.0.0 - Simplified: Chỉ cần product_id và flash_sale_price
 */
export interface AddProductToFlashSaleDto {
  product_id: number;
  flash_sale_price: number; // Phải < product.selling_price
}

/**
 * Update Flash Sale Product DTO
 * PATCH /admin/flash-sales/:flash_sale_id/products/:product_id
 * v2.0.0 - Simplified: Chỉ có thể cập nhật flash_sale_price
 */
export interface UpdateFlashSaleProductDto {
  flash_sale_price?: number;
}

/**
 * Query Flash Sales DTO
 * GET /flash-sales?status=ONGOING&page=1&limit=10
 */
export interface QueryFlashSalesDto extends PaginationQueryDto {
  status?: FlashSaleStatus;
  search?: string;
  is_active?: boolean;
}

/**
 * Flash Sale Statistics (Admin)
 * Thống kê Flash Sale
 * v2.0.0 - Simplified: Không còn tracking quantity_sold
 */
export interface FlashSaleStatsDto {
  total_revenue: number; // Tổng doanh thu
  total_orders: number; // Tổng đơn hàng
  unique_customers: number; // Số khách hàng unique
  best_selling_product?: {
    product_id: number;
    product_name: string;
  };
}

// ==================== User Types ====================

export interface UserProfileResponseDto {
  user_id: number;
  full_name: string;
  email: string;
  phone: string; // ⭐ REQUIRED - For Flash Sale tracking
  avatar_url?: string;
  role: 'user' | 'admin';
  is_banned: boolean;
  is_email_verified: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateProfileDto {
  full_name?: string;
  phone?: string; // ⭐ Important for Flash Sale

}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

// ==================== Admin Types ====================

export interface AdminCustomerResponseDto {
  user_id: number;
  full_name: string;
  email: string;
  phone: string; // ⭐ For Flash Sale tracking
  avatar_url?: string;
  role: 'user' | 'admin';
  is_banned: boolean;
  is_email_verified: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
  total_orders?: number;
  total_spent?: number;
}

// ==================== Standard Response Types ====================

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  statusCode: number;
  timestamp: string;
  errors?: Record<string, string[]>;
}

// ==================== Serial Types ====================

export type SerialStatus = 'IN_STOCK' | 'EXPORTED' | 'SOLD' | 'RETURNED' | 'UNDER_WARRANTY';

export interface SerialResponseDto {
  serial_id: number;
  serial_number: string;
  product_id: number;
  product?: {
    product_id: number;
    product_name: string;
    sku: string;
  };
  status: SerialStatus;
  // Warranty mirror fields (from Warranty Demo API)
  warranty_status?: BrandWarrantyStatus; // 'UNKNOWN' | 'ACTIVE' | 'EXPIRED'
  warranty_end?: string; // Date string from API
  last_warranty_check_at?: string; // Timestamp
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface CreateSerialDto {
  serial_number: string;
  product_id: number;
  status?: SerialStatus;
  notes?: string;
}

export interface UpdateSerialDto {
  serial_number?: string;
  status?: SerialStatus;
  notes?: string;
}

// Removed: CanActivateWarrantyResponseDto - Backend no longer has this endpoint
// Warranty activation is now automatic when Invoice PAID or Order COMPLETED

// Warranty History Types
export type WarrantyClaimDecision = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface WarrantyClaimDto {
  claim_id: string; // UUID
  received_at: string; // ISO timestamp
  decision: WarrantyClaimDecision;
  reject_reason: string | null;
  note: string;
  result_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface WarrantyHistoryResponseDto {
  serial: SerialResponseDto;
  warranty_status: BrandWarrantyStatus;
  warranty_start: string; // Date string (YYYY-MM-DD)
  warranty_end: string; // Date string (YYYY-MM-DD)
  claims: WarrantyClaimDto[];
  total_claims: number;
  is_processing: boolean; // true if there's at least one PENDING claim
}

// ==================== Warehouse Types ====================

export type WarehouseReceiptStatus = 'DRAFT' | 'COMPLETED'|'CANCELLED';
export type WarehouseIssueStatus = 'DRAFT' | 'COMPLETED'|'CANCELLED';
export type WarehouseIssueType = 'SALE' | 'WARRANTY' | 'RETURN' | 'TRANSFER' | 'OTHER';

export interface SerialInfoDto {
  serial_number: string;
  unit_price?: number;
  // manufacture_date removed - no longer needed
}

export interface WarehouseReceiptItemDto {
  receipt_item_id?: number;
  receipt_id?: number;
  product_id: number;
  serial_number?: string; // Serial number (backend returns this directly)
  serials?: SerialInfoDto[]; // For create/update (new structure)
  unit_price?: number;
  notes?: string;
  product?: {
    product_id: number;
    product_name: string;
    sku: string;
    [key: string]: any;
  };
}

export interface WarehouseReceiptResponseDto {
  receipt_id: number;
  receipt_code: string;
  receipt_date: string;
  receipt_type: "PURCHASE" | "CUSTOMER_RETURN";
  status: WarehouseReceiptStatus;
  supplier_name?: string;
  notes?: string;
  created_by: number;
  items: WarehouseReceiptItemDto[];
  created_at: string;
  updated_at: string;
  creator: {
    user_id: number;
    full_name: string;
    email: string;
    phone: string;
    avatar_url?: string;
  };
}

export interface CreateWarehouseReceiptDto {
  receipt_date: string;
  receipt_type: "PURCHASE" | "CUSTOMER_RETURN";
  supplier_id?: number;
  supplier_name?: string;
  notes?: string;
  items: {
    product_id: number;
    unit_price?: number;
    serial_numbers: string[];
  }[];
}

export interface ConfirmWarehouseReceiptDto {
  // Không cần body, chỉ cần POST để confirm
}

export interface WarehouseIssueItemDto {
  issue_item_id?: number;
  product_id: number;
  serial_ids: number[];
}

export interface WarehouseIssueResponseDto {
  issue_id: number;
  issue_code: string;
  issue_date: string;
  status: WarehouseIssueStatus;
  issue_type: WarehouseIssueType;
  invoice_id?: number;
  destination?: string;
  notes?: string;
  created_by: number;
  responsible_user_id?: number;
  items?: WarehouseIssueItemDto[];
  created_at: string;
  updated_at: string;
}

export interface CreateWarehouseIssueDto {
  issue_date: string;
  issue_type: WarehouseIssueType;
  invoice_id?: number;
  recipient?: string;
  destination?: string;
  notes?: string;
  items: {
    product_id: number;
    serial_ids: number[];
  }[];
}

// ==================== Invoice Types ====================

export type InvoiceType = 'ONLINE' | 'POS';
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'CANCELLED' | 'PAID';

export interface InvoiceItemResponseDto {
  invoice_item_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  discount_amount?: number;
  notes?: string;
  product?: {
    product_id: number;
    product_name: string;
    sku: string;
  };
  serial?: {
    serial_id: number;
    serial_number: string;
  };
}
export interface InvoiceResponseDto {
  invoice_id: number;
  invoice_code: string;
  invoice_date: string;
  status: InvoiceStatus;
  invoice_type: InvoiceType;
  order_id?: number;
  customer_id?: number;
  customer_name: string;
  customer_phone: string;
  customer_address?: string;
  customer_tax_code?: string;
  total_amount: number;
  tax_amount: number;
  tax_rate: number;
  final_amount: number;
  notes?: string;
  items: InvoiceItemResponseDto[];
  warehouseIssues?: WarehouseIssueResponseDto[];
  warehouse_issue_ids?: number[];
  created_at: string;
  updated_at: string;
}

export interface CreateInvoicePosDto {
  invoice_date?: string;
  customer_id?: number;
  customer_name: string;
  customer_phone: string;
  customer_address?: string;
  customer_tax_code?: string;
  tax_rate?: number;
  notes?: string;
  items: {
    product_id: number;
    quantity: number;
    unit_price: number;
    discount_amount?: number;
    notes?: string;
  }[];
}

export interface SerialMappingDto {
  order_item_id: number;
  serial_id: number;
}

export interface CreateInvoiceFromOrderDto {
  order_id: number;
  invoice_date?: string;
  tax_rate?: number;
  notes?: string;
  serial_mappings: SerialMappingDto[];
}

export interface InvoiceFiltersDto extends PaginationQueryDto {
  status?: InvoiceStatus;
  invoice_type?: InvoiceType;
  start_date?: string;
  end_date?: string;
}

// ==================== Warranty Types ====================

export type WarrantyStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
export type BrandWarrantyStatus = 'NOT_ACTIVATED' | 'ACTIVE' | 'EXPIRED';
export type WarrantyDecision = 'APPROVED' | 'REJECTED' | null;

export interface WarrantyResponseDto {
  warranty_id: number;
  warranty_code: string;
  serial_id: number;
  serial?: {
    serial_id: number;
    serial_number: string;
    product_id: number;
    product?: {
      product_id: number;
      product_name: string;
    };
  };
  invoice_id: number;
  invoice?: {
    invoice_id: number;
    invoice_code: string;
    invoice_date: string;
  };
  activation_date: string;
  start_date: string;
  end_date: string;
  warranty_period_months: number;
  status: WarrantyStatus;
  brand_warranty_status?: BrandWarrantyStatus; // Trạng thái từ hệ thống hãng
  decision?: WarrantyDecision; // Quyết định từ hãng (APPROVED/REJECTED)
  decision_reason?: string; // Lý do từ chối (nếu REJECTED)
  activated_by: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ActivateWarrantyDto {
  serial_id: number;
  invoice_id: number;
  start_date?: string;
  warranty_period_months?: number;
  notes?: string;
}

export interface WarrantyStatusResponseDto {
  warranty_id: number;
  status: WarrantyStatus;
  start_date: string;
  end_date: string;
  days_remaining: number;
  is_expired: boolean;
}

export interface WarrantyFiltersDto extends PaginationQueryDto {
  status?: WarrantyStatus;
  serial_id?: number;
}

// Check warranty result from brand system
export interface CheckWarrantyResultDto {
  warranty_id: number;
  decision: WarrantyDecision;
  decision_reason?: string;
  brand_warranty_status: BrandWarrantyStatus;
}

// Send warranty to brand (create warehouse issue)
export interface SendWarrantyDto {
  serial_id: number;
  issue_date?: string; // Optional, default = today
  notes?: string;
}

// ==================== Warehouse Inventory Types ====================

export type InventoryStatus = 'in-stock' | 'low-stock' | 'out-of-stock';

export interface WarehouseLocationDto {
  id?: number;
  name?: string;
  stock?: number;
}

export interface InventoryItemResponseDto {
  id: number;
  productName: string;
  sku: string;
  category: string;
  status: InventoryStatus;
  totalStock: number;
  sold_count: number;
  cost: number;
  warehouseLocations: WarehouseLocationDto[];
}

export interface InventoryStatsResponseDto {
  all: number;
  'in-stock': number;
  'low-stock': number;
  'out-of-stock': number;
}

export interface InventoryQueryDto {
  search?: string;
  status?: InventoryStatus | 'all';
}