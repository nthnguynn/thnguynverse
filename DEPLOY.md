# Triển khai thnguynverse lên Debian

Stack: **GitHub → clone → Node 20 + PM2 + Nginx + Certbot (HTTPS), PostgreSQL cài thẳng trên server.**

> Thay các giá trị in hoa: `DOMAIN`, `GH_USER`, `MAT_KHAU_DB`, `MA_PIN`.
> Giả định Debian 12, đăng nhập bằng user thường có quyền `sudo` (không chạy bằng root).

---

## 0) Trên máy local — đẩy code lên GitHub (private)

```bash
# Kiểm tra CHẮC CHẮN .env không bị commit (phải không in ra gì)
git ls-files | grep -E "^\.env$"

git add -A
git commit -m "Chuẩn bị deploy"
# Nếu chưa có remote:
git remote add origin git@github.com:GH_USER/thnguynverse.git
git branch -M main
git push -u origin main
```

`.env` đã nằm trong `.gitignore` nên **không** lên GitHub — đúng ý (chứa secret). Trên server sẽ tạo `.env` riêng.

---

## 1) Trên server — cài gói nền

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl nginx

# Node 20 (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # v20.x

# PM2
sudo npm install -g pm2
```

## 2) PostgreSQL

```bash
sudo apt install -y postgresql
sudo -u postgres psql -c "CREATE USER tnv WITH PASSWORD 'MAT_KHAU_DB';"
sudo -u postgres psql -c "CREATE DATABASE thnguynverse OWNER tnv;"
```

Chuỗi kết nối (local nên không cần SSL):
`postgresql://tnv:MAT_KHAU_DB@localhost:5432/thnguynverse`

## 3) Lấy code + tạo .env

```bash
cd ~
git clone https://github.com/GH_USER/thnguynverse.git
cd thnguynverse

# Tạo .env production
cat > .env <<EOF
DATABASE_URL="postgresql://tnv:MAT_KHAU_DB@localhost:5432/thnguynverse"
APP_PIN="MA_PIN"
SESSION_SECRET="$(openssl rand -base64 48)"
EOF
chmod 600 .env
```

## 4) Cài deps, tạo bảng, build

```bash
# KHÔNG đặt NODE_ENV=production trước bước này (sẽ thiếu devDeps để build)
npm ci
npx prisma db push      # tạo bảng theo schema
npm run build           # prisma generate + next build
```

## 5) Chạy bằng PM2 + tự khởi động khi reboot

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup systemd      # chạy đúng dòng lệnh mà nó in ra (có sudo)
pm2 status
```

App giờ chạy ở `http://127.0.0.1:3000` (chỉ nội bộ).

## 6) Nginx reverse proxy

```bash
sudo tee /etc/nginx/sites-available/thnguynverse >/dev/null <<'EOF'
server {
    listen 80;
    server_name DOMAIN;

    client_max_body_size 20m;   # cho upload file ~15MB

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

# Nhớ thay DOMAIN thật trong file vừa tạo, rồi:
sudo sed -i 's/DOMAIN/note.example.com/' /etc/nginx/sites-available/thnguynverse
sudo ln -sf /etc/nginx/sites-available/thnguynverse /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

> Trước bước HTTPS: trỏ bản ghi **A** của `DOMAIN` về IP server.

## 7) HTTPS (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d DOMAIN
```

Certbot tự thêm cấu hình 443 + chuyển hướng http→https + tự gia hạn.
Cookie phiên có cờ `Secure` (vì `NODE_ENV=production`) nên **bắt buộc chạy HTTPS** mới đăng nhập được.

## 8) Tường lửa (tuỳ chọn, khuyến nghị)

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

---

## Cập nhật code về sau

```bash
cd ~/thnguynverse
git pull
npm ci
npx prisma db push      # chỉ khi đổi schema (thêm/sửa cột)
npm run build
pm2 reload thnguynverse
```

## Ghi nhớ

- **Ảnh/file upload** lưu ở `public/uploads/` trên server — `git pull` không đụng tới (đã gitignore), nên không mất. Nên `pg_dump` + backup thư mục này định kỳ.
- **Đổi mã:** sửa `APP_PIN` trong `.env` rồi `pm2 reload thnguynverse`.
- **SESSION_SECRET**: giữ bí mật; đổi nó sẽ khiến mọi phiên đang đăng nhập bị đăng xuất.
- **Xem log:** `pm2 logs thnguynverse`.
- **Backup DB:** `pg_dump -U tnv thnguynverse > backup.sql` (chạy với quyền phù hợp).
