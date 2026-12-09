# thnguynverse

Web cá nhân để **ghi lại mọi thứ**: note Markdown, link/bookmark, task, file/ảnh đính kèm.
Khóa bằng **mã PIN**. Dữ liệu lưu ở **PostgreSQL (Neon/Supabase)**.

Stack: Next.js (App Router) · TypeScript · Tailwind · Prisma · jose (session cookie).

## 1. Cấu hình môi trường

Mở file `.env` và điền:

```env
DATABASE_URL="postgresql://..."   # chuỗi kết nối Neon (có ?sslmode=require)
APP_PIN="246810"                   # mã PIN bạn muốn
SESSION_SECRET="chuoi-ngau-nhien"  # khóa ký cookie, đổi thành chuỗi dài
```

### Lấy DATABASE_URL từ Neon

1. Vào https://neon.tech → tạo project (miễn phí).
2. Chọn **Connection string** → copy dạng `postgresql://user:pass@...neon.tech/db?sslmode=require`.
3. Dán vào `DATABASE_URL`.

## 2. Tạo bảng trong database

```bash
npm run db:migrate   # tạo migration + bảng (lần đầu)
# hoặc nhanh gọn:
npm run db:push      # đẩy schema thẳng lên DB, không tạo file migration
```

## 3. Chạy

```bash
npm run dev
```

Mở http://localhost:3000 → nhập PIN → dùng.

## Lệnh hữu ích

| Lệnh | Việc |
|------|------|
| `npm run dev` | Chạy dev server |
| `npm run build` | Build production (tự `prisma generate`) |
| `npm run db:studio` | Mở Prisma Studio xem/sửa dữ liệu |
| `npm run db:push` | Đồng bộ schema lên DB |

## Mô hình dữ liệu

- **Item**: `type` (NOTE / LINK / TASK), `title`, `content` (markdown), `url`, `done`, `pinned`, `tags[]`.
- **Attachment**: file đính kèm của một Item.

## Lưu ý về file upload

Hiện file được lưu vào thư mục `public/uploads` trên máy chủ.
- Chạy **local**: hoạt động tốt.
- Deploy **Vercel** (serverless): ổ đĩa không bền vững → cần đổi sang object storage
  (Supabase Storage, S3, Cloudflare R2, UploadThing…). Chỉ cần sửa lại hàm `saveFiles`
  trong `src/app/actions/items.ts`.

## Bảo mật

- Toàn bộ app bị chặn bởi `src/middleware.ts`; chưa có cookie phiên hợp lệ → về `/login`.
- PIN so sánh bằng `timingSafeEqual`; phiên là JWT ký HS256 trong cookie `httpOnly`, hạn 30 ngày.
- Đổi `SESSION_SECRET` thành chuỗi ngẫu nhiên dài trước khi deploy.
