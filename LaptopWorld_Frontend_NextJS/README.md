# LaptopWorld Frontend

Giao diện mua sắm điện tử xây dựng với Next.js 15, TypeScript và Tailwind CSS, gồm trang khách hàng và bảng điều khiển quản trị.

## Tính năng nổi bật
- Trang cửa hàng: danh mục, flash sale, sản phẩm nổi bật, đánh giá khách hàng, liên hệ nhanh (Zalo/FB/điện thoại).
- Trang quản trị: quản lý sản phẩm, đơn hàng, kho, khách hàng, thống kê (xem tại `app/admin`).
- Xác thực/ủy quyền dựa trên cookie, auto refresh token; bảo vệ route khách hàng/admin.
- Tích hợp API qua `NEXT_PUBLIC_API_URL` với lớp `apiClient` hỗ trợ refresh session.

## Yêu cầu
- Node.js >= 18
- npm (dựa trên `package-lock.json`)

## Cài đặt & chạy
```bash
npm install
npm run dev
```
Ứng dụng mặc định chạy tại `http://localhost:3000`.

## Biến môi trường
Tạo file `.env.local` ở thư mục gốc:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```
Điều chỉnh URL theo backend thực tế.

## Scripts
- `npm run dev` – chạy môi trường phát triển.
- `npm run build` – build production.
- `npm run start` – chạy production build.
- `npm run lint` – kiểm tra lint.

## Cấu trúc nhanh
- `app/` – routes Next.js (`/` khách hàng, `/admin` quản trị).
- `components/` – UI chia theo `customer`, `admin`, `ui`, ... 
- `services/` – gọi API (REST) cho sản phẩm, đơn hàng, người dùng, v.v.
- `contexts/` – Auth, Cart, Wishlist, Notification, StoreInfo.
- `lib/` – helper xác thực, slug, websocket, utils.
- `data/` – mock data cho UI.
- `assets/` & `public/` – hình ảnh banner, favicon.

## Ghi chú phát triển
- UI dùng Tailwind + Radix UI + shadcn.
- State bất đồng bộ qua TanStack Query; form với React Hook Form + Zod.
- Một số dữ liệu tạm dùng mock (`data/`); cần nối backend thực tế để có đầy đủ chức năng.

