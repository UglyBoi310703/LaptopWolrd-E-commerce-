# Database Documentation

Tài liệu chi tiết về cấu trúc database của ElectroShop Backend.

## 📋 Mục lục

- [Tổng quan](#tổng-quan)
- [Sơ đồ ERD](#sơ-đồ-erd)
- [Danh sách bảng](#danh-sách-bảng)
- [Chi tiết bảng](#chi-tiết-bảng)
- [Relationships](#relationships)
- [Indexes](#indexes)
- [Enums](#enums)

## 🎯 Tổng quan

Database sử dụng **MySQL 8.0** với:

- Character set: `utf8mb4`
- Collation: `utf8mb4_unicode_ci`
- Timezone: `+07:00` (Asia/Ho_Chi_Minh)
- ORM: TypeORM

## 📊 Sơ đồ ERD

### Core Entities

```
User ──┬── Address
       ├── Cart ── CartItem ── Product
       ├── Order ──┬── OrderItem ── Product
       │           ├── Payment
       │           ├── OrderStatusHistory
       │           └── Invoice ── InvoiceItem
       ├── Review ── Product
       ├── Wishlist ── Product
       └── Notification

Product ──┬── Category
          ├── Brand
          ├── ProductImage
          ├── FlashSaleProduct ── FlashSale
          └── Serial ── WarehouseReceiptItem ── WarehouseReceipt

WarehouseReceipt ── WarehouseReceiptItem
WarehouseIssue ── WarehouseIssueItem ── Invoice
```

## 📑 Danh sách bảng

1. **users** - Người dùng
2. **addresses** - Địa chỉ giao hàng
3. **categories** - Danh mục sản phẩm
4. **brands** - Thương hiệu
5. **category_brands** - Bảng trung gian giữa category và brand
6. **products** - Sản phẩm
7. **product_images** - Hình ảnh sản phẩm
8. **carts** - Giỏ hàng
9. **cart_items** - Chi tiết giỏ hàng
10. **orders** - Đơn hàng
11. **order_items** - Chi tiết đơn hàng
12. **order_status_history** - Lịch sử thay đổi trạng thái đơn hàng
13. **payments** - Thanh toán
14. **payment_methods** - Phương thức thanh toán
15. **invoices** - Hóa đơn
16. **invoice_items** - Chi tiết hóa đơn
17. **reviews** - Đánh giá sản phẩm
18. **wishlist** - Danh sách yêu thích
19. **flash_sales** - Chương trình flash sale
20. **flash_sale_products** - Sản phẩm trong flash sale
21. **warehouse_receipts** - Phiếu nhập kho
22. **warehouse_receipt_items** - Chi tiết phiếu nhập kho
23. **warehouse_issues** - Phiếu xuất kho
24. **warehouse_issue_items** - Chi tiết phiếu xuất kho
25. **serials** - Serial số sản phẩm
26. **notifications** - Thông báo
27. **settings** - Cài đặt hệ thống
28. **smtp_configs** - Cấu hình SMTP
29. **store_info** - Thông tin cửa hàng
30. **policies** - Chính sách

## 📝 Chi tiết bảng

### 1. users

Lưu thông tin người dùng (khách hàng và admin).

| Cột                        | Kiểu                           | Mô tả                                        |
| -------------------------- | ------------------------------ | -------------------------------------------- |
| user_id                    | INT PRIMARY KEY AUTO_INCREMENT | ID người dùng                                |
| full_name                  | VARCHAR(255)                   | Họ và tên                                    |
| email                      | VARCHAR(255) UNIQUE            | Email (duy nhất)                             |
| password                   | VARCHAR(255) NULLABLE          | Mật khẩu đã hash (null nếu đăng nhập Google) |
| avatar_url                 | VARCHAR(500) NULLABLE          | URL avatar                                   |
| avatar_public_id           | VARCHAR(255) NULLABLE          | Public ID trên Cloudinary                    |
| role                       | ENUM('USER', 'ADMIN')          | Vai trò (mặc định: USER)                     |
| is_banned                  | BOOLEAN                        | Đã bị khóa (mặc định: false)                 |
| is_email_verified          | BOOLEAN                        | Email đã xác thực (mặc định: false)          |
| phone                      | VARCHAR(20) NULLABLE           | Số điện thoại                                |
| refresh_token              | VARCHAR(255) NULLABLE          | Refresh token JWT                            |
| email_verify_token         | VARCHAR(255) NULLABLE          | Token xác thực email                         |
| email_verify_expires       | DATETIME NULLABLE              | Thời hạn token xác thực email                |
| password_reset_token       | VARCHAR(255) NULLABLE          | Token reset mật khẩu                         |
| password_reset_otp         | VARCHAR(6) NULLABLE            | OTP reset mật khẩu (6 số)                    |
| password_reset_otp_expires | DATETIME NULLABLE              | Thời hạn OTP reset mật khẩu                  |
| last_login                 | DATETIME NULLABLE              | Lần đăng nhập cuối                           |
| created_at                 | TIMESTAMP                      | Ngày tạo                                     |
| updated_at                 | TIMESTAMP                      | Ngày cập nhật                                |

**Indexes:**

- PRIMARY KEY (user_id)
- UNIQUE KEY (email)

**Relationships:**

- One-to-One với `carts`
- One-to-Many với `addresses`, `orders`, `reviews`, `wishlist`, `notifications`

---

### 2. addresses

Địa chỉ giao hàng của người dùng.

| Cột            | Kiểu                           | Mô tả                              |
| -------------- | ------------------------------ | ---------------------------------- |
| address_id     | INT PRIMARY KEY AUTO_INCREMENT | ID địa chỉ                         |
| user_id        | INT                            | ID người dùng (FK → users.user_id) |
| recipient_name | VARCHAR(255)                   | Tên người nhận                     |
| phone          | VARCHAR(20)                    | Số điện thoại                      |
| province       | VARCHAR(100)                   | Tỉnh/Thành phố                     |
| district       | VARCHAR(100)                   | Quận/Huyện                         |
| ward           | VARCHAR(100)                   | Phường/Xã                          |
| detail_address | TEXT                           | Địa chỉ chi tiết                   |
| is_default     | BOOLEAN                        | Địa chỉ mặc định (mặc định: false) |
| created_at     | TIMESTAMP                      | Ngày tạo                           |
| updated_at     | TIMESTAMP                      | Ngày cập nhật                      |

**Indexes:**

- PRIMARY KEY (address_id)
- FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE

---

### 3. categories

Danh mục sản phẩm (hỗ trợ nhiều cấp).

| Cột             | Kiểu                           | Mô tả                                         |
| --------------- | ------------------------------ | --------------------------------------------- |
| category_id     | INT PRIMARY KEY AUTO_INCREMENT | ID danh mục                                   |
| name            | VARCHAR(255) UNIQUE            | Tên danh mục                                  |
| slug            | VARCHAR(255) UNIQUE NULLABLE   | URL slug                                      |
| description     | TEXT NULLABLE                  | Mô tả                                         |
| parent_id       | INT NULLABLE                   | ID danh mục cha (FK → categories.category_id) |
| is_active       | BOOLEAN                        | Đang hoạt động (mặc định: true)               |
| image_url       | VARCHAR(500) NULLABLE          | URL hình ảnh                                  |
| image_public_id | VARCHAR(255) NULLABLE          | Public ID hình ảnh trên Cloudinary            |
| created_at      | TIMESTAMP                      | Ngày tạo                                      |
| updated_at      | TIMESTAMP                      | Ngày cập nhật                                 |

**Indexes:**

- PRIMARY KEY (category_id)
- UNIQUE KEY (name)
- UNIQUE KEY (slug)
- FOREIGN KEY (parent_id) REFERENCES categories(category_id)

**Relationships:**

- Self-referencing (parent-child)
- Many-to-Many với `brands` (qua `category_brands`)
- One-to-Many với `products`

---

### 4. brands

Thương hiệu sản phẩm.

| Cột             | Kiểu                           | Mô tả                           |
| --------------- | ------------------------------ | ------------------------------- |
| brand_id        | INT PRIMARY KEY AUTO_INCREMENT | ID thương hiệu                  |
| brand_name      | VARCHAR(255) UNIQUE            | Tên thương hiệu                 |
| slug            | VARCHAR(255)                   | URL slug                        |
| description     | TEXT NULLABLE                  | Mô tả                           |
| is_active       | BOOLEAN                        | Đang hoạt động (mặc định: true) |
| image_url       | VARCHAR(500) NULLABLE          | URL logo                        |
| image_public_id | VARCHAR(255) NULLABLE          | Public ID logo trên Cloudinary  |
| created_at      | TIMESTAMP                      | Ngày tạo                        |
| updated_at      | TIMESTAMP                      | Ngày cập nhật                   |

**Indexes:**

- PRIMARY KEY (brand_id)
- UNIQUE KEY (brand_name)

**Relationships:**

- Many-to-Many với `categories` (qua `category_brands`)
- One-to-Many với `products`

---

### 5. category_brands

Bảng trung gian giữa categories và brands.

| Cột         | Kiểu | Mô tả                                     |
| ----------- | ---- | ----------------------------------------- |
| category_id | INT  | ID danh mục (FK → categories.category_id) |
| brand_id    | INT  | ID thương hiệu (FK → brands.brand_id)     |

**Indexes:**

- PRIMARY KEY (category_id, brand_id)
- FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE
- FOREIGN KEY (brand_id) REFERENCES brands(brand_id) ON DELETE CASCADE

---

### 6. products

Sản phẩm.

| Cột               | Kiểu                           | Mô tả                                     |
| ----------------- | ------------------------------ | ----------------------------------------- |
| product_id        | INT PRIMARY KEY AUTO_INCREMENT | ID sản phẩm                               |
| product_name      | VARCHAR(255)                   | Tên sản phẩm                              |
| slug              | VARCHAR(255)                   | URL slug                                  |
| sku               | VARCHAR(100) UNIQUE            | Mã SKU (duy nhất)                         |
| brand_id          | INT NULLABLE                   | ID thương hiệu (FK → brands.brand_id)     |
| category_id       | INT                            | ID danh mục (FK → categories.category_id) |
| original_price    | DECIMAL(15,0)                  | Giá gốc                                   |
| selling_price     | DECIMAL(15,0)                  | Giá bán                                   |
| stock_quantity    | INT                            | Số lượng tồn kho (mặc định: 0)            |
| reserved_quantity | INT                            | Số lượng đã được đặt (mặc định: 0)        |
| short_description | TEXT NULLABLE                  | Mô tả ngắn                                |
| full_description  | LONGTEXT NULLABLE              | Mô tả đầy đủ                              |
| specifications    | JSON NULLABLE                  | Thông số kỹ thuật (JSON)                  |
| sold_count        | INT                            | Số lượng đã bán (mặc định: 0)             |
| view_count        | INT                            | Số lượt xem (mặc định: 0)                 |
| is_featured       | BOOLEAN                        | Sản phẩm nổi bật (mặc định: false)        |
| is_active         | BOOLEAN                        | Đang hoạt động (mặc định: true)           |
| created_at        | TIMESTAMP                      | Ngày tạo                                  |
| updated_at        | TIMESTAMP                      | Ngày cập nhật                             |

**Indexes:**

- PRIMARY KEY (product_id)
- UNIQUE KEY (sku)
- FOREIGN KEY (brand_id) REFERENCES brands(brand_id) ON DELETE CASCADE
- FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE

**Computed Field:**

- `available_quantity` = `stock_quantity - reserved_quantity` (tính toán)

**Relationships:**

- Many-to-One với `brands`, `categories`
- One-to-Many với `product_images`, `cart_items`, `order_items`, `reviews`, `serials`

---

### 7. product_images

Hình ảnh sản phẩm.

| Cột             | Kiểu                           | Mô tả                                  |
| --------------- | ------------------------------ | -------------------------------------- |
| image_id        | INT PRIMARY KEY AUTO_INCREMENT | ID hình ảnh                            |
| product_id      | INT                            | ID sản phẩm (FK → products.product_id) |
| image_url       | VARCHAR(500)                   | URL hình ảnh                           |
| image_public_id | VARCHAR(255) NULLABLE          | Public ID trên Cloudinary              |
| display_order   | INT                            | Thứ tự hiển thị (mặc định: 0)          |

**Indexes:**

- PRIMARY KEY (image_id)
- FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE

---

### 8. carts

Giỏ hàng của người dùng (mỗi user có 1 giỏ hàng).

| Cột     | Kiểu                           | Mô tả                              |
| ------- | ------------------------------ | ---------------------------------- |
| cart_id | INT PRIMARY KEY AUTO_INCREMENT | ID giỏ hàng                        |
| user_id | INT UNIQUE                     | ID người dùng (FK → users.user_id) |

**Indexes:**

- PRIMARY KEY (cart_id)
- UNIQUE KEY (user_id)
- FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE

**Relationships:**

- One-to-One với `users`
- One-to-Many với `cart_items`

---

### 9. cart_items

Chi tiết sản phẩm trong giỏ hàng.

| Cột          | Kiểu                           | Mô tả                                  |
| ------------ | ------------------------------ | -------------------------------------- |
| cart_item_id | INT PRIMARY KEY AUTO_INCREMENT | ID chi tiết giỏ hàng                   |
| cart_id      | INT                            | ID giỏ hàng (FK → carts.cart_id)       |
| product_id   | INT                            | ID sản phẩm (FK → products.product_id) |
| quantity     | INT                            | Số lượng                               |

**Indexes:**

- PRIMARY KEY (cart_item_id)
- FOREIGN KEY (cart_id) REFERENCES carts(cart_id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE

---

### 10. orders

Đơn hàng.

| Cột              | Kiểu                           | Mô tả                                        |
| ---------------- | ------------------------------ | -------------------------------------------- |
| order_id         | INT PRIMARY KEY AUTO_INCREMENT | ID đơn hàng                                  |
| user_id          | INT                            | ID người dùng (FK → users.user_id)           |
| status           | ENUM                           | Trạng thái (xem [Enums](#enums))             |
| order_code       | VARCHAR(30) UNIQUE             | Mã đơn hàng (duy nhất)                       |
| payment_method   | ENUM                           | Phương thức thanh toán (xem [Enums](#enums)) |
| total_amount     | DECIMAL(10,2)                  | Tổng tiền (mặc định: 0)                      |
| shipping_address | TEXT                           | Địa chỉ giao hàng                            |
| recipient_name   | VARCHAR(255)                   | Tên người nhận                               |
| phone            | VARCHAR(20)                    | Số điện thoại                                |
| note             | TEXT NULLABLE                  | Ghi chú                                      |
| created_at       | TIMESTAMP                      | Ngày tạo                                     |
| updated_at       | TIMESTAMP                      | Ngày cập nhật                                |

**Indexes:**

- PRIMARY KEY (order_id)
- UNIQUE KEY (order_code)
- FOREIGN KEY (user_id) REFERENCES users(user_id)

**Relationships:**

- Many-to-One với `users`
- One-to-Many với `order_items`, `payments`, `order_status_history`
- One-to-One với `invoices`

---

### 11. order_items

Chi tiết sản phẩm trong đơn hàng.

| Cột           | Kiểu                           | Mô tả                                  |
| ------------- | ------------------------------ | -------------------------------------- |
| order_item_id | INT PRIMARY KEY AUTO_INCREMENT | ID chi tiết đơn hàng                   |
| order_id      | INT                            | ID đơn hàng (FK → orders.order_id)     |
| product_id    | INT                            | ID sản phẩm (FK → products.product_id) |
| quantity      | INT                            | Số lượng                               |
| unitPrice     | DECIMAL(10,2)                  | Giá đơn vị tại thời điểm đặt hàng      |

**Indexes:**

- PRIMARY KEY (order_item_id)
- FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE

---

### 12. order_status_history

Lịch sử thay đổi trạng thái đơn hàng.

| Cột        | Kiểu                           | Mô tả                                  |
| ---------- | ------------------------------ | -------------------------------------- |
| history_id | INT PRIMARY KEY AUTO_INCREMENT | ID lịch sử                             |
| order_id   | INT                            | ID đơn hàng (FK → orders.order_id)     |
| old_status | ENUM NULLABLE                  | Trạng thái cũ                          |
| new_status | ENUM                           | Trạng thái mới                         |
| changed_by | INT NULLABLE                   | ID người thay đổi (FK → users.user_id) |
| note       | TEXT NULLABLE                  | Ghi chú                                |
| created_at | TIMESTAMP                      | Thời gian thay đổi                     |

**Indexes:**

- PRIMARY KEY (history_id)
- FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE
- FOREIGN KEY (changed_by) REFERENCES users(user_id)

---

### 13. payments

Thanh toán.

| Cột           | Kiểu                    | Mô tả                                        |
| ------------- | ----------------------- | -------------------------------------------- |
| id            | VARCHAR(36) PRIMARY KEY | UUID                                         |
| order_id      | INT                     | ID đơn hàng (FK → orders.order_id)           |
| method        | ENUM                    | Phương thức thanh toán (xem [Enums](#enums)) |
| status        | ENUM                    | Trạng thái thanh toán (xem [Enums](#enums))  |
| amount        | DECIMAL(10,2)           | Số tiền                                      |
| transactionId | VARCHAR(255) NULLABLE   | Mã giao dịch (VNPay, v.v.)                   |
| created_at    | TIMESTAMP               | Ngày tạo                                     |
| updated_at    | TIMESTAMP               | Ngày cập nhật                                |

**Indexes:**

- PRIMARY KEY (id)
- FOREIGN KEY (order_id) REFERENCES orders(order_id)

---

### 14. invoices

Hóa đơn (có thể từ đơn hàng online hoặc bán tại cửa hàng).

| Cột               | Kiểu                           | Mô tả                                                           |
| ----------------- | ------------------------------ | --------------------------------------------------------------- |
| invoice_id        | INT PRIMARY KEY AUTO_INCREMENT | ID hóa đơn                                                      |
| invoice_code      | VARCHAR(50) UNIQUE             | Mã hóa đơn (duy nhất)                                           |
| invoice_date      | DATE                           | Ngày phát hành                                                  |
| status            | ENUM                           | Trạng thái (DRAFT, ISSUED, PAID, CANCELLED)                     |
| invoice_type      | ENUM                           | Loại (ONLINE, POS)                                              |
| order_id          | INT NULLABLE                   | ID đơn hàng (FK → orders.order_id, nếu type=ONLINE)             |
| customer_id       | INT NULLABLE                   | ID khách hàng (FK → users.user_id, nullable cho khách vãng lai) |
| customer_name     | VARCHAR(255)                   | Tên khách hàng                                                  |
| customer_phone    | VARCHAR(20)                    | Số điện thoại                                                   |
| customer_address  | VARCHAR(500) NULLABLE          | Địa chỉ                                                         |
| customer_tax_code | VARCHAR(20) NULLABLE           | Mã số thuế                                                      |
| total_amount      | DECIMAL(15,2)                  | Tổng tiền                                                       |
| tax_amount        | DECIMAL(15,2)                  | Thuế VAT (mặc định: 0)                                          |
| final_amount      | DECIMAL(15,2)                  | Tổng tiền sau thuế                                              |
| payment_method    | ENUM NULLABLE                  | Phương thức thanh toán                                          |
| payment_reference | VARCHAR(255) NULLABLE          | Mã tham chiếu thanh toán                                        |
| notes             | TEXT NULLABLE                  | Ghi chú                                                         |
| created_at        | TIMESTAMP                      | Ngày tạo                                                        |
| updated_at        | TIMESTAMP                      | Ngày cập nhật                                                   |

**Indexes:**

- PRIMARY KEY (invoice_id)
- UNIQUE KEY (invoice_code)
- INDEX (order_id)
- FOREIGN KEY (order_id) REFERENCES orders(order_id)
- FOREIGN KEY (customer_id) REFERENCES users(user_id)

**Relationships:**

- One-to-One với `orders` (nếu invoice_type=ONLINE)
- One-to-Many với `invoice_items`, `warehouse_issues`

---

### 15. invoice_items

Chi tiết hóa đơn.

| Cột             | Kiểu                           | Mô tả                                  |
| --------------- | ------------------------------ | -------------------------------------- |
| invoice_item_id | INT PRIMARY KEY AUTO_INCREMENT | ID chi tiết hóa đơn                    |
| invoice_id      | INT                            | ID hóa đơn (FK → invoices.invoice_id)  |
| product_id      | INT                            | ID sản phẩm (FK → products.product_id) |
| product_name    | VARCHAR(255)                   | Tên sản phẩm (lưu tại thời điểm bán)   |
| quantity        | INT                            | Số lượng                               |
| unit_price      | DECIMAL(15,2)                  | Giá đơn vị                             |
| total_price     | DECIMAL(15,2)                  | Tổng tiền                              |

**Indexes:**

- PRIMARY KEY (invoice_item_id)
- FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(product_id)

---

### 16. reviews

Đánh giá sản phẩm.

| Cột               | Kiểu                           | Mô tả                                          |
| ----------------- | ------------------------------ | ---------------------------------------------- |
| review_id         | INT PRIMARY KEY AUTO_INCREMENT | ID đánh giá                                    |
| user_id           | INT                            | ID người dùng (FK → users.user_id)             |
| product_id        | INT                            | ID sản phẩm (FK → products.product_id)         |
| order_id          | INT                            | ID đơn hàng (FK → orders.order_id)             |
| rating            | INT                            | Điểm đánh giá (1-5)                            |
| comment           | TEXT                           | Nội dung đánh giá                              |
| is_visible        | BOOLEAN                        | Hiển thị công khai (mặc định: true)            |
| approved_manually | BOOLEAN                        | Đã được admin duyệt thủ công (mặc định: false) |
| approved_by       | INT NULLABLE                   | ID admin duyệt                                 |
| flagged           | BOOLEAN                        | Bị AI flagged (mặc định: false)                |
| flag_reason       | TEXT NULLABLE                  | Lý do flagged                                  |
| flagged_at        | DATETIME NULLABLE              | Thời gian flagged                              |
| deleted_by        | INT NULLABLE                   | ID admin xóa                                   |
| deleted_reason    | TEXT NULLABLE                  | Lý do xóa                                      |
| deleted_at        | DATETIME NULLABLE              | Thời gian xóa                                  |
| created_at        | TIMESTAMP                      | Ngày tạo                                       |
| updated_at        | TIMESTAMP                      | Ngày cập nhật                                  |

**Indexes:**

- PRIMARY KEY (review_id)
- FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
- FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE

---

### 17. wishlist

Danh sách yêu thích.

| Cột         | Kiểu                           | Mô tả                                  |
| ----------- | ------------------------------ | -------------------------------------- |
| wishlist_id | INT PRIMARY KEY AUTO_INCREMENT | ID                                     |
| user_id     | INT                            | ID người dùng (FK → users.user_id)     |
| product_id  | INT                            | ID sản phẩm (FK → products.product_id) |
| added_at    | TIMESTAMP                      | Ngày thêm                              |

**Indexes:**

- PRIMARY KEY (wishlist_id)
- UNIQUE KEY (user_id, product_id)
- FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE

---

### 18. flash_sales

Chương trình flash sale.

| Cột           | Kiểu                           | Mô tả                                            |
| ------------- | ------------------------------ | ------------------------------------------------ |
| flash_sale_id | INT PRIMARY KEY AUTO_INCREMENT | ID flash sale                                    |
| name          | VARCHAR(255)                   | Tên chương trình                                 |
| description   | TEXT NULLABLE                  | Mô tả                                            |
| start_time    | TIMESTAMP                      | Thời gian bắt đầu                                |
| end_time      | TIMESTAMP                      | Thời gian kết thúc                               |
| status        | ENUM                           | Trạng thái (UPCOMING, ONGOING, ENDED, CANCELLED) |
| is_active     | BOOLEAN                        | Đang hoạt động (mặc định: true)                  |
| created_at    | TIMESTAMP                      | Ngày tạo                                         |
| updated_at    | TIMESTAMP                      | Ngày cập nhật                                    |

**Indexes:**

- PRIMARY KEY (flash_sale_id)

**Relationships:**

- One-to-Many với `flash_sale_products`

---

### 19. flash_sale_products

Sản phẩm trong flash sale.

| Cột                   | Kiểu                           | Mô tả                                          |
| --------------------- | ------------------------------ | ---------------------------------------------- |
| flash_sale_product_id | INT PRIMARY KEY AUTO_INCREMENT | ID                                             |
| flash_sale_id         | INT                            | ID flash sale (FK → flash_sales.flash_sale_id) |
| product_id            | INT                            | ID sản phẩm (FK → products.product_id)         |
| flash_price           | DECIMAL(15,0)                  | Giá flash sale                                 |
| quantity_limit        | INT NULLABLE                   | Giới hạn số lượng mua                          |
| created_at            | TIMESTAMP                      | Ngày tạo                                       |

**Indexes:**

- PRIMARY KEY (flash_sale_product_id)
- FOREIGN KEY (flash_sale_id) REFERENCES flash_sales(flash_sale_id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE

---

### 20. warehouse_receipts

Phiếu nhập kho.

| Cột                 | Kiểu                           | Mô tả                                          |
| ------------------- | ------------------------------ | ---------------------------------------------- |
| receipt_id          | INT PRIMARY KEY AUTO_INCREMENT | ID phiếu nhập                                  |
| receipt_code        | VARCHAR(50) UNIQUE             | Mã phiếu nhập (duy nhất)                       |
| receipt_date        | DATE                           | Ngày nhập kho                                  |
| status              | ENUM                           | Trạng thái (DRAFT, COMPLETED, CANCELLED)       |
| receipt_type        | ENUM                           | Loại (PURCHASE, CUSTOMER_RETURN)               |
| responsible_user_id | INT NULLABLE                   | ID người chịu trách nhiệm (FK → users.user_id) |
| supplier_name       | VARCHAR(255) NULLABLE          | Tên nhà cung cấp                               |
| notes               | TEXT NULLABLE                  | Ghi chú                                        |
| created_by          | INT                            | ID người tạo (FK → users.user_id)              |
| created_at          | TIMESTAMP                      | Ngày tạo                                       |
| updated_at          | TIMESTAMP                      | Ngày cập nhật                                  |

**Indexes:**

- PRIMARY KEY (receipt_id)
- UNIQUE KEY (receipt_code)
- FOREIGN KEY (created_by) REFERENCES users(user_id)
- FOREIGN KEY (responsible_user_id) REFERENCES users(user_id)

**Relationships:**

- One-to-Many với `warehouse_receipt_items`

---

### 21. warehouse_receipt_items

Chi tiết phiếu nhập kho.

| Cột             | Kiểu                           | Mô tả                                              |
| --------------- | ------------------------------ | -------------------------------------------------- |
| receipt_item_id | INT PRIMARY KEY AUTO_INCREMENT | ID chi tiết                                        |
| receipt_id      | INT                            | ID phiếu nhập (FK → warehouse_receipts.receipt_id) |
| product_id      | INT                            | ID sản phẩm (FK → products.product_id)             |
| quantity        | INT                            | Số lượng nhập                                      |
| unit_price      | DECIMAL(15,2)                  | Giá nhập                                           |
| total_price     | DECIMAL(15,2)                  | Tổng tiền                                          |

**Indexes:**

- PRIMARY KEY (receipt_item_id)
- FOREIGN KEY (receipt_id) REFERENCES warehouse_receipts(receipt_id) ON DELETE CASCADE
- FOREIGN KEY (product_id) REFERENCES products(product_id)

**Relationships:**

- One-to-Many với `serials` (khi status=COMPLETED, hệ thống tạo serials)

---

### 22. warehouse_issues

Phiếu xuất kho (từ hóa đơn).

| Cột                 | Kiểu                           | Mô tả                                          |
| ------------------- | ------------------------------ | ---------------------------------------------- |
| issue_id            | INT PRIMARY KEY AUTO_INCREMENT | ID phiếu xuất                                  |
| issue_code          | VARCHAR(50) UNIQUE             | Mã phiếu xuất (duy nhất)                       |
| issue_date          | DATE                           | Ngày xuất kho                                  |
| status              | ENUM                           | Trạng thái (DRAFT, COMPLETED, CANCELLED)       |
| invoice_id          | INT NULLABLE                   | ID hóa đơn (FK → invoices.invoice_id)          |
| responsible_user_id | INT NULLABLE                   | ID người chịu trách nhiệm (FK → users.user_id) |
| notes               | TEXT NULLABLE                  | Ghi chú                                        |
| created_by          | INT                            | ID người tạo (FK → users.user_id)              |
| created_at          | TIMESTAMP                      | Ngày tạo                                       |
| updated_at          | TIMESTAMP                      | Ngày cập nhật                                  |

**Indexes:**

- PRIMARY KEY (issue_id)
- UNIQUE KEY (issue_code)
- FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id)
- FOREIGN KEY (created_by) REFERENCES users(user_id)
- FOREIGN KEY (responsible_user_id) REFERENCES users(user_id)

**Relationships:**

- Many-to-One với `invoices`
- One-to-Many với `warehouse_issue_items`

---

### 23. warehouse_issue_items

Chi tiết phiếu xuất kho (liên kết với serial).

| Cột           | Kiểu                           | Mô tả                                          |
| ------------- | ------------------------------ | ---------------------------------------------- |
| issue_item_id | INT PRIMARY KEY AUTO_INCREMENT | ID chi tiết                                    |
| issue_id      | INT                            | ID phiếu xuất (FK → warehouse_issues.issue_id) |
| serial_id     | INT                            | ID serial (FK → serials.serial_id)             |
| product_id    | INT                            | ID sản phẩm (FK → products.product_id)         |

**Indexes:**

- PRIMARY KEY (issue_item_id)
- FOREIGN KEY (issue_id) REFERENCES warehouse_issues(issue_id) ON DELETE CASCADE
- FOREIGN KEY (serial_id) REFERENCES serials(serial_id)
- FOREIGN KEY (product_id) REFERENCES products(product_id)

---

### 24. serials

Serial số sản phẩm (quản lý từng đơn vị sản phẩm).

| Cột                    | Kiểu                           | Mô tả                                                                 |
| ---------------------- | ------------------------------ | --------------------------------------------------------------------- |
| serial_id              | INT PRIMARY KEY AUTO_INCREMENT | ID serial                                                             |
| serial_number          | VARCHAR(100) UNIQUE            | Số serial (duy nhất)                                                  |
| product_id             | INT                            | ID sản phẩm (FK → products.product_id)                                |
| receipt_item_id        | INT                            | ID chi tiết phiếu nhập (FK → warehouse_receipt_items.receipt_item_id) |
| status                 | ENUM                           | Trạng thái (IN_STOCK, EXPORTED, SOLD, RETURNED, UNDER_WARRANTY)       |
| warranty_status        | ENUM NULLABLE                  | Trạng thái bảo hành (NOT_ACTIVATED, ACTIVE, EXPIRED)                  |
| warranty_end           | DATE NULLABLE                  | Ngày hết hạn bảo hành                                                 |
| last_warranty_check_at | TIMESTAMP NULLABLE             | Lần kiểm tra bảo hành cuối                                            |
| notes                  | TEXT NULLABLE                  | Ghi chú                                                               |
| created_at             | TIMESTAMP                      | Ngày tạo                                                              |
| updated_at             | TIMESTAMP                      | Ngày cập nhật                                                         |

**Indexes:**

- PRIMARY KEY (serial_id)
- UNIQUE KEY (serial_number)
- INDEX (product_id)
- INDEX (receipt_item_id)
- FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
- FOREIGN KEY (receipt_item_id) REFERENCES warehouse_receipt_items(receipt_item_id) ON DELETE CASCADE

**Relationships:**

- Many-to-One với `products`, `warehouse_receipt_items`

**Vòng đời Serial:**

1. **IN_STOCK**: Trong kho, chưa xuất
2. **EXPORTED**: Đã xuất kho (chưa bán)
3. **SOLD**: Đã bán (có hóa đơn)
4. **RETURNED**: Đã trả lại
5. **UNDER_WARRANTY**: Đang bảo hành

---

### 25. notifications

Thông báo cho người dùng.

| Cột             | Kiểu                           | Mô tả                                            |
| --------------- | ------------------------------ | ------------------------------------------------ |
| notification_id | INT PRIMARY KEY AUTO_INCREMENT | ID thông báo                                     |
| user_id         | INT                            | ID người dùng (FK → users.user_id)               |
| title           | VARCHAR(255)                   | Tiêu đề                                          |
| message         | TEXT                           | Nội dung                                         |
| type            | ENUM                           | Loại (order, payment, review, promotion, system) |
| reference_id    | INT NULLABLE                   | ID tham chiếu (order_id, payment_id, v.v.)       |
| link_url        | VARCHAR(255) NULLABLE          | Link URL                                         |
| is_read         | BOOLEAN                        | Đã đọc (mặc định: false)                         |
| created_at      | TIMESTAMP                      | Ngày tạo                                         |
| read_at         | DATETIME NULLABLE              | Thời gian đọc                                    |

**Indexes:**

- PRIMARY KEY (notification_id)
- FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE

---

### 26. settings

Cài đặt hệ thống.

| Cột         | Kiểu                           | Mô tả         |
| ----------- | ------------------------------ | ------------- |
| setting_id  | INT PRIMARY KEY AUTO_INCREMENT | ID            |
| key         | VARCHAR(255) UNIQUE            | Key cài đặt   |
| value       | TEXT                           | Giá trị       |
| description | TEXT NULLABLE                  | Mô tả         |
| created_at  | TIMESTAMP                      | Ngày tạo      |
| updated_at  | TIMESTAMP                      | Ngày cập nhật |

**Indexes:**

- PRIMARY KEY (setting_id)
- UNIQUE KEY (key)

---

### 27. smtp_configs

Cấu hình SMTP cho email.

| Cột        | Kiểu                           | Mô tả           |
| ---------- | ------------------------------ | --------------- |
| config_id  | INT PRIMARY KEY AUTO_INCREMENT | ID              |
| host       | VARCHAR(255)                   | SMTP host       |
| port       | INT                            | SMTP port       |
| secure     | BOOLEAN                        | Sử dụng SSL/TLS |
| auth_user  | VARCHAR(255)                   | Username        |
| auth_pass  | VARCHAR(255)                   | Password        |
| from_email | VARCHAR(255)                   | Email gửi       |
| from_name  | VARCHAR(255)                   | Tên người gửi   |
| is_active  | BOOLEAN                        | Đang hoạt động  |
| created_at | TIMESTAMP                      | Ngày tạo        |
| updated_at | TIMESTAMP                      | Ngày cập nhật   |

---

### 28. store_info

Thông tin cửa hàng.

| Cột        | Kiểu                           | Mô tả         |
| ---------- | ------------------------------ | ------------- |
| info_id    | INT PRIMARY KEY AUTO_INCREMENT | ID            |
| store_name | VARCHAR(255)                   | Tên cửa hàng  |
| address    | TEXT                           | Địa chỉ       |
| phone      | VARCHAR(20)                    | Số điện thoại |
| email      | VARCHAR(255)                   | Email         |
| tax_code   | VARCHAR(50) NULLABLE           | Mã số thuế    |
| logo_url   | VARCHAR(500) NULLABLE          | Logo          |
| created_at | TIMESTAMP                      | Ngày tạo      |
| updated_at | TIMESTAMP                      | Ngày cập nhật |

---

### 29. policies

Chính sách cửa hàng (chính sách bảo hành, đổi trả, v.v.).

| Cột         | Kiểu                           | Mô tả           |
| ----------- | ------------------------------ | --------------- |
| policy_id   | INT PRIMARY KEY AUTO_INCREMENT | ID              |
| title       | VARCHAR(255)                   | Tiêu đề         |
| content     | LONGTEXT                       | Nội dung        |
| policy_type | VARCHAR(50)                    | Loại chính sách |
| is_active   | BOOLEAN                        | Đang hoạt động  |
| created_at  | TIMESTAMP                      | Ngày tạo        |
| updated_at  | TIMESTAMP                      | Ngày cập nhật   |

---

## 🔗 Relationships

### User Relationships

- **User → Cart**: One-to-One
- **User → Address**: One-to-Many
- **User → Order**: One-to-Many
- **User → Review**: One-to-Many
- **User → Wishlist**: One-to-Many
- **User → Notification**: One-to-Many

### Product Relationships

- **Product → Category**: Many-to-One
- **Product → Brand**: Many-to-One
- **Product → ProductImage**: One-to-Many
- **Product → CartItem**: One-to-Many
- **Product → OrderItem**: One-to-Many
- **Product → Review**: One-to-Many
- **Product → Serial**: One-to-Many

### Order Relationships

- **Order → User**: Many-to-One
- **Order → OrderItem**: One-to-Many
- **Order → Payment**: One-to-Many
- **Order → OrderStatusHistory**: One-to-Many
- **Order → Invoice**: One-to-One (optional)

### Warehouse Relationships

- **WarehouseReceipt → WarehouseReceiptItem**: One-to-Many
- **WarehouseReceiptItem → Serial**: One-to-Many (khi completed)
- **Invoice → WarehouseIssue**: One-to-Many
- **WarehouseIssue → WarehouseIssueItem**: One-to-Many
- **WarehouseIssueItem → Serial**: Many-to-One

## 📊 Indexes

### Primary Keys

Tất cả các bảng đều có PRIMARY KEY là ID tự tăng.

### Foreign Keys

Các foreign keys đều có index để tối ưu join queries.

### Unique Indexes

- `users.email`
- `products.sku`
- `orders.order_code`
- `invoices.invoice_code`
- `serials.serial_number`
- `categories.name`, `categories.slug`
- `brands.brand_name`
- `wishlist(user_id, product_id)` - composite unique

## 📋 Enums

### OrderStatus

```typescript
PENDING; // Chờ xử lý
CONFIRMED; // Đã xác nhận
PROCESSING; // Đang xử lý
SHIPPED; // Đã giao hàng
DELIVERED; // Đã nhận hàng
CANCELLED; // Đã hủy
RETURNED; // Đã trả lại
```

### PaymentMethod

```typescript
COD; // Thanh toán khi nhận hàng
VNPAY; // Thanh toán qua VNPay
CREDIT_CARD; // Thẻ tín dụng
BANK_TRANSFER; // Chuyển khoản
```

### PaymentStatus

```typescript
PENDING; // Chờ thanh toán
PROCESSING; // Đang xử lý
COMPLETED; // Hoàn thành
FAILED; // Thất bại
CANCELLED; // Đã hủy
REFUNDED; // Đã hoàn tiền
```

### UserRole

```typescript
USER; // Người dùng
ADMIN; // Quản trị viên
```

### FlashSaleStatus

```typescript
UPCOMING; // Sắp diễn ra
ONGOING; // Đang diễn ra
ENDED; // Đã kết thúc
CANCELLED; // Đã hủy
```

### SerialStatus

```typescript
IN_STOCK; // Trong kho
EXPORTED; // Đã xuất kho
SOLD; // Đã bán
RETURNED; // Đã trả lại
UNDER_WARRANTY; // Đang bảo hành
```

### InvoiceStatus

```typescript
DRAFT; // Nháp
ISSUED; // Đã phát hành
PAID; // Đã thanh toán
CANCELLED; // Đã hủy
```

### ReceiptStatus

```typescript
DRAFT; // Nháp
COMPLETED; // Đã hoàn tất
CANCELLED; // Đã hủy
```

### NotificationType

```typescript
order; // Thông báo đơn hàng
payment; // Thông báo thanh toán
review; // Thông báo đánh giá
promotion; // Thông báo khuyến mãi
system; // Thông báo hệ thống
```

## 🔄 Workflow

### Quy trình Đặt hàng

1. User thêm sản phẩm vào Cart
2. User tạo Order từ Cart
3. Order có status = PENDING
4. User thanh toán (tạo Payment)
5. Nếu thanh toán thành công → Order status = CONFIRMED
6. Admin xử lý → Order status = PROCESSING
7. Admin xuất kho → Tạo WarehouseIssue → Serial status = EXPORTED
8. Đơn hàng được giao → Order status = SHIPPED
9. Khách nhận hàng → Order status = DELIVERED → Tạo Invoice → Serial status = SOLD

### Quy trình Nhập kho

1. Admin tạo WarehouseReceipt (status = DRAFT)
2. Thêm WarehouseReceiptItems
3. Khi hoàn tất → status = COMPLETED
4. Hệ thống tự động tạo Serial cho từng sản phẩm (status = IN_STOCK)
5. Cập nhật stock_quantity trong Products

### Quy trình Xuất kho

1. Từ Invoice → Tạo WarehouseIssue
2. Chọn Serial từ kho (status = IN_STOCK)
3. Tạo WarehouseIssueItem
4. Khi hoàn tất → Serial status = EXPORTED
5. Khi Invoice status = PAID → Serial status = SOLD

---

**Lưu ý:** Tài liệu này được tạo dựa trên code hiện tại. Có thể có sự khác biệt nhỏ với database thực tế nếu có migration chưa được cập nhật.
