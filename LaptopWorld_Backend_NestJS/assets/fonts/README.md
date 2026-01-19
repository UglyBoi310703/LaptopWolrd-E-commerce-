# Font hỗ trợ tiếng Việt cho PDF

Để PDF hiển thị đúng tiếng Việt, bạn cần download và đặt font TTF vào thư mục này.

## ⚠️ QUAN TRỌNG

**Nếu không có font trong thư mục này, PDF sẽ hiển thị sai ký tự tiếng Việt (ví dụ: "Hóa đơn" → "H?a ??n")**

## Cách 1: Download Noto Sans (Khuyến nghị)

### Bước 1: Truy cập Google Fonts
- Link: https://fonts.google.com/noto/specimen/Noto+Sans
- Hoặc: https://fonts.google.com/download?family=Noto%20Sans

### Bước 2: Download font
1. Click nút "Download family" (tải xuống toàn bộ font family)
2. Giải nén file ZIP vừa download

### Bước 3: Copy font vào thư mục
Từ thư mục đã giải nén, copy 2 file sau vào `assets/fonts/`:
- `NotoSans-Regular.ttf` → đổi tên thành `NotoSans-Regular.ttf`
- `NotoSans-Bold.ttf` → đổi tên thành `NotoSans-Bold.ttf`

**Cấu trúc thư mục sau khi copy:**
```
assets/
  fonts/
    NotoSans-Regular.ttf
    NotoSans-Bold.ttf
```

### Bước 4: Restart server
Sau khi copy font, restart NestJS server để font được load.

## Cách 2: Download từ GitHub (Nhanh hơn)

1. Truy cập: https://github.com/google/fonts/tree/main/ofl/notosans
2. Download file:
   - `NotoSans-Regular.ttf`
   - `NotoSans-Bold.ttf`
3. Copy vào `assets/fonts/`

## Cách 3: Sử dụng font khác hỗ trợ tiếng Việt

Bạn có thể sử dụng bất kỳ font TTF nào hỗ trợ tiếng Việt:
- **Roboto**: https://fonts.google.com/specimen/Roboto
- **Open Sans**: https://fonts.google.com/specimen/Open+Sans
- **Arial Unicode MS** (nếu có trong hệ thống)

Sau khi download, đổi tên file thành:
- `NotoSans-Regular.ttf` (cho font regular)
- `NotoSans-Bold.ttf` (cho font bold)

Hoặc cập nhật code trong `src/common/utils/pdf.service.ts` để sử dụng tên font khác.

## Kiểm tra font đã được cài đặt

Sau khi copy font, restart server và kiểm tra log:
- ✅ Nếu thấy không có warning → Font đã được load thành công
- ⚠️ Nếu thấy warning về font → Kiểm tra lại đường dẫn và tên file

## Troubleshooting

**Vấn đề: Font vẫn không hiển thị đúng**
1. Kiểm tra tên file phải chính xác: `NotoSans-Regular.ttf` và `NotoSans-Bold.ttf`
2. Kiểm tra file có tồn tại trong `assets/fonts/`
3. Restart server sau khi copy font
4. Kiểm tra quyền truy cập file (file phải readable)

**Vấn đề: Font quá lớn**
- Noto Sans là font Unicode đầy đủ nên file khá lớn (~500KB mỗi file)
- Có thể sử dụng font nhẹ hơn như Roboto hoặc Open Sans

