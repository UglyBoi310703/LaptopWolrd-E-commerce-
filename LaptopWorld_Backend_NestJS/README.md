# ElectroShop Backend

Backend API cho nền tảng thương mại điện tử bán thiết bị điện tử (laptop, điện thoại, v.v.) được xây dựng với NestJS theo kiến trúc Clean Architecture.

## 📋 Mục lục

- [Tổng quan](#tổng-quan)
- [Tính năng](#tính-năng)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Yêu cầu hệ thống](#yêu-cầu-hệ-thống)
- [Cài đặt](#cài-đặt)
- [Cấu hình](#cấu-hình)
- [Chạy ứng dụng](#chạy-ứng-dụng)
- [API Documentation](#api-documentation)
- [Cấu trúc dự án](#cấu-trúc-dự-án)
- [Database](#database)
- [Docker](#docker)
- [Migration](#migration)
- [Testing](#testing)
- [Tác giả](#tác-giả)

## 🎯 Tổng quan

ElectroShop Backend là một RESTful API backend được xây dựng với NestJS, cung cấp các tính năng đầy đủ cho một hệ thống e-commerce bao gồm:

- Quản lý người dùng và xác thực
- Quản lý sản phẩm, danh mục, thương hiệu
- Quản lý giỏ hàng và đơn hàng
- Quản lý phiếu nhập/xuất kho
- Hệ thống thanh toán (VNPay, COD)
- Quản lý kho và serial số
- Hệ thống đánh giá và phản hồi
- Flash sale và khuyến mãi
- Thông báo real-time (WebSocket)
- Xuất hóa đơn/phiếu nhập kho, xuất kho PDF
- Quản lý bảo hành

## ✨ Tính năng

### Xác thực & Phân quyền

- Đăng ký/Đăng nhập với email và mật khẩu
- JWT authentication (Access Token + Refresh Token)
- Xác thực email qua OTP
- Quên mật khẩu với OTP
- Phân quyền dựa trên vai trò (User, Admin)

### Quản lý Sản phẩm

- CRUD sản phẩm với nhiều hình ảnh
- Quản lý danh mục (category) nhiều cấp
- Quản lý thương hiệu (brand)
- Tìm kiếm và lọc sản phẩm
- Quản lý tồn kho và số lượng dự trữ
- Quản lý serial số cho từng sản phẩm

### Đơn hàng & Thanh toán

- Tạo và quản lý đơn hàng
- Thanh toán VNPay và COD
- Quản lý trạng thái đơn hàng
- Lịch sử thay đổi trạng thái
- Xuất hóa đơn PDF

### Quản lý Kho

- Phiếu nhập kho (warehouse receipt)
- Phiếu xuất kho (warehouse issue)
- Quản lý serial số theo vòng đời
- Tích hợp bảo hành

### Khác

- Giỏ hàng và danh sách yêu thích
- Hệ thống đánh giá với AI moderation
- Flash sale với cron job tự động
- Thông báo real-time qua WebSocket
- Thống kê và báo cáo
- Upload hình ảnh lên Cloudinary

## 🛠 Công nghệ sử dụng

### Core Framework

- **NestJS** - Progressive Node.js framework
- **TypeScript** - Typed JavaScript
- **TypeORM** - ORM cho MySQL

### Database

- **MySQL 8.0** - Database chính
- **Redis** - Caching và queue (BullMQ)

### Authentication & Security

- **JWT** - JSON Web Tokens
- **Passport** - Authentication middleware
- **bcrypt** - Password hashing
- **class-validator** - DTO validation

### Payment & Integration

- **VNPay** - Payment gateway
- **Cloudinary** - Image storage

### Other Libraries

- **Swagger** - API documentation
- **Socket.io** - WebSocket for real-time
- **BullMQ** - Job queue
- **Nodemailer** - Email service
- **PDFKit** - PDF generation
- **Sharp** - Image processing

## 📦 Yêu cầu hệ thống

- **Node.js** >= 18.x
- **npm** >= 9.x hoặc **yarn**
- **MySQL** >= 8.0
- **Redis** (tùy chọn, cho queue và cache)
- **Docker** & **Docker Compose** (nếu chạy qua Docker)

## 🚀 Cài đặt

### 1. Clone repository

```bash
git clone <repository-url>
cd LaptopWorld_Backend
```

### 2. Cài đặt dependencies

```bash
npm install
```

### 3. Cấu hình môi trường

Tạo file `.env` trong thư mục gốc:

```env
# Application
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000
BASE_URL=http://localhost:5000

# Database
DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_USER=laptopworld
DATABASE_PASSWORD=laptopworld123
DATABASE_NAME=laptopworld_db
DATABASE_TIMEZONE=+07:00

# JWT
JWT_ACCESS_SECRET=your-access-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_ACCESS_EXPIRES_IN=900s
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=12

# Email
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM_NAME=ElectroShop

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# VNPay
VNPAY_TMN_CODE=your-tmn-code
VNPAY_SECRET_KEY=your-secret-key
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:3000/payment/vnpay/callback
VNPAY_IPN_URL=http://localhost:5000/api/payments/vnpay-ipn

# Cloudinary (nếu dùng)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Warranty Demo API
WARRANTY_DEMO_BASE_URL=https://your-warranty-api-url
```

### 4. Chạy database

#### Cách 1: Sử dụng Docker Compose (Khuyến nghị)

```bash
docker-compose up -d mysql redis
```

#### Cách 2: Cài đặt MySQL và Redis thủ công

Tạo database MySQL:

```sql
CREATE DATABASE laptopworld_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. Chạy migrations

```bash
npm run migration:run
```

## ⚙️ Cấu hình

### Database Configuration

Database được cấu hình trong `src/config/configuration.ts`. Bạn có thể override các giá trị mặc định qua biến môi trường.

### Timezone

Hệ thống mặc định sử dụng múi giờ Việt Nam (UTC+7). Được cấu hình trong:

- `src/main.ts`: `process.env.TZ = 'Asia/Ho_Chi_Minh'`
- MySQL: `DATABASE_TIMEZONE=+07:00`

## 🏃 Chạy ứng dụng

### Development mode

```bash
npm run start:dev
```

Ứng dụng sẽ chạy tại: `http://localhost:5000`

### Production mode

```bash
# Build
npm run build

# Start
npm run start:prod
```

### Sử dụng Docker

```bash
# Build và chạy tất cả services
docker-compose up -d

# Chỉ chạy API
docker-compose up api

# Xem logs
docker-compose logs -f api
```

## 📚 API Documentation

Sau khi chạy ứng dụng, truy cập:

- **Swagger UI**: `http://localhost:5000/docs`
- **API Base URL**: `http://localhost:5000/api`

### Authentication

API sử dụng JWT Bearer Token. Để xác thực:

1. Đăng nhập qua endpoint `/api/auth/login`
2. Copy `accessToken` từ response
3. Thêm vào header: `Authorization: Bearer <accessToken>`

### Postman Collection

File `postman_collection.json` chứa collection đầy đủ các API endpoints để import vào Postman.

## 📁 Cấu trúc dự án

```
src/
├── addresses/          # Quản lý địa chỉ
├── auth/              # Xác thực và phân quyền
├── brands/            # Quản lý thương hiệu
├── cart/              # Giỏ hàng
├── categories/        # Danh mục sản phẩm
├── common/            # Utilities, guards, interceptors, filters
├── config/            # Cấu hình ứng dụng
├── flash-sales/       # Flash sale
├── invoices/          # Hóa đơn
├── mail/              # Email service
├── migrations/        # Database migrations
├── notifications/     # Thông báo
├── orders/            # Đơn hàng
├── payment-methods/   # Phương thức thanh toán
├── payments/          # Thanh toán
├── products/          # Sản phẩm
├── reviews/           # Đánh giá
├── serials/           # Serial số
├── settings/          # Cài đặt hệ thống
├── statistics/        # Thống kê
├── upload/            # Upload file
├── users/             # Người dùng
├── warehouses/        # Quản lý kho
├── wishlist/          # Danh sách yêu thích
├── app.module.ts      # Root module
└── main.ts            # Entry point
```

## 🗄️ Database

Xem file [DATABASE.md](./DATABASE.md) để biết chi tiết về:

- Sơ đồ database
- Các bảng và relationships
- Mô tả từng bảng
- Indexes và constraints

## 🐳 Docker

### Docker Compose Services

- **api**: NestJS application (port 5000)
- **mysql**: MySQL 8.0 database (port 3306)
- **phpmyadmin**: phpMyAdmin interface (port 8080)

### Tạo file `docker-compose.yml`
File đã có sẵn ở thư mục gốc; nếu cần tự tạo lại, sao chép nội dung này:
```yaml
services:
  api:
    build: .
    container_name: laptopworld_api
    env_file:
      - .env
    ports:
      - '5000:5000'
    depends_on:
      - mysql
    command: >
      sh -c "npm install &&
             npm run build &&
             npm run migration:run &&
             npm run start:prod"
    volumes:
      - .:/usr/src/app
    restart: unless-stopped

  mysql:
    image: mysql:8.0
    container_name: laptopworld_mysql
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: 123456
      MYSQL_DATABASE: laptopworld_db
      MYSQL_USER: laptopworld
      MYSQL_PASSWORD: laptopworld123
      TZ: Asia/Ho_Chi_Minh
    command: --default-time-zone='+07:00'
    ports:
      - '3306:3306'
    volumes:
      - mysql_data:/var/lib/mysql

volumes:
  mysql_data:
```

### Build Docker image

```bash
docker build -t electroshop-backend .
```

### Run với Docker Compose

```bash
# Start tất cả services
docker-compose up -d

# Stop tất cả services
docker-compose down

# Xem logs
docker-compose logs -f

# Rebuild và restart
docker-compose up -d --build
```

## 🔄 Migration

### Tạo migration mới

```bash
npm run migration:generate -- src/migrations/migration-name
```

### Chạy migrations

```bash
npm run migration:run
```

### Revert migration

Migration files được lưu trong `src/migrations/`. Để revert, bạn cần tạo migration mới để rollback thay đổi.

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 🔐 Security Best Practices

1. **Không commit file `.env`** vào git
2. Sử dụng **strong secrets** cho JWT
3. Enable **HTTPS** trong production
4. Cấu hình **CORS** đúng với frontend URL
5. Sử dụng **rate limiting** cho các API endpoints
6. Validate và sanitize tất cả user inputs

## 📝 Scripts có sẵn

```bash
npm run start          # Chạy production
npm run start:dev      # Chạy development với watch mode
npm run build          # Build project
npm run format         # Format code với Prettier
npm run lint           # Lint code với ESLint
npm run migration:generate  # Tạo migration mới
npm run migration:run  # Chạy migrations
```

## 🐛 Troubleshooting

### Lỗi kết nối database

- Kiểm tra MySQL đã chạy chưa
- Kiểm tra credentials trong `.env`
- Kiểm tra firewall/port 3306

### Lỗi migration

- Đảm bảo database đã được tạo
- Kiểm tra user có quyền tạo bảng
- Xem logs để biết lỗi cụ thể

### Lỗi Redis (nếu dùng)

- Kiểm tra Redis đã chạy chưa
- Kiểm tra port 6379 có bị block không

## 📄 License

MIT License

## 👤 Tác giả
**UglyBoi3107**

