##  LaptopWorld – Hệ thống E‑Commerce (Backend NestJS + Frontend Next.js)

LaptopWorld là một dự án thương mại điện tử bán laptop và thiết bị điện tử, gồm **backend API (NestJS)** và **frontend web app (Next.js)** trong cùng một repo.

###  Cấu trúc thư mục

```bash
LaptopWorld (e- commerce)/
├── LaptopWorld_Backend_NestJS/   # RESTful API, auth, đơn hàng, kho, thanh toán, ...
└── LaptopWorld_Frontend_NextJS/  # Giao diện khách hàng + admin, Next.js 15 + Tailwind
```

Chi tiết hơn:

- **LaptopWorld_Backend_NestJS**: Mô tả đầy đủ trong `LaptopWorld_Backend_NestJS/README.md`
- **LaptopWorld_Frontend_NextJS**: Mô tả đầy đủ trong `LaptopWorld_Frontend_NextJS/README.md`

---

## ⚙️ Yêu cầu chung

- **Node.js** ≥ 18
- **npm** (sử dụng theo `package-lock.json` của từng project)
- **MySQL 8** và (tuỳ chọn) **Redis** nếu chạy backend theo hướng dẫn chi tiết trong backend README

---

## Cách chạy nhanh (local)

### 1. Backend – NestJS API

```bash
cd "LaptopWorld_Backend_NestJS"
npm install
```

Tạo file `.env` theo mẫu trong `LaptopWorld_Backend_NestJS/README.md` (phần **Cấu hình môi trường**), sau đó:

```bash
npm run migration:run   # nếu lần đầu setup DB
npm run start:dev
```

Mặc định API chạy tại: `http://localhost:5000` với base URL `http://localhost:5000/api`.

> Đọc thêm chi tiết: `LaptopWorld_Backend_NestJS/README.md`

### 2. Frontend – Next.js App

Mở terminal mới:

```bash
cd "LaptopWorld_Frontend_NextJS"
npm install
```

Tạo file `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Sau đó:

```bash
npm run dev
```

Frontend chạy tại: `http://localhost:3000`.

> Đọc thêm chi tiết: `LaptopWorld_Frontend_NextJS/README.md`

---

##  Luồng hệ thống

- **Khách hàng** truy cập web tại `http://localhost:3000`, xem danh mục, sản phẩm, flash sale, thêm vào giỏ hàng, thanh toán (VNPay/COD).
- **Admin** đăng nhập và truy cập dashboard tại `/admin` để quản lý thương hiệu, danh mục, sản phẩm, flashsale, đơn hàng, kho, thống kê.
- **Frontend** gọi API qua `NEXT_PUBLIC_API_URL` tới backend NestJS, sử dụng cookie + refresh token để duy trì phiên đăng nhập.

---
##  Công nghệ chính

- **Backend**: NestJS, TypeScript, TypeORM, MySQL, Redis (tùy chọn), JWT, VNPay, Cloudinary, WebSocket, Swagger.
- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn UI, React Hook Form + Zod, TanStack Query.

Chi tiết stack và tính năng xem tại README riêng của từng phần.

---

##  Tác giả

- **UglyBoi3107**


