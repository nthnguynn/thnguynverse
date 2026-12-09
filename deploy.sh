#!/usr/bin/env bash
# Triển khai / cập nhật thnguynverse chỉ bằng 1 lệnh.
#
# Lần đầu (tạo DB + .env luôn):
#   DBPASS="matkhau-db" PIN="246810" bash deploy.sh
# Các lần sau (chỉ cập nhật code):
#   bash deploy.sh
#
# Biến có thể override: APP_PORT (mặc định 1609), REPO, APP_DIR, DB_NAME, DB_USER.
set -euo pipefail

REPO="${REPO:-https://github.com/nthnguynn/thnguynverse.git}"
APP_DIR="${APP_DIR:-$HOME/thnguynverse}"
APP_PORT="${APP_PORT:-1609}"
NAME="thnguynverse"
DB_NAME="${DB_NAME:-thnguynverse}"
DB_USER="${DB_USER:-tnv}"

echo "==> [1/5] Lấy code"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only
else
  git clone "$REPO" "$APP_DIR"
fi
cd "$APP_DIR"

echo "==> [2/5] Đảm bảo database"
if command -v psql >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
  if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1; then
    : "${DBPASS:?Lần đầu cần truyền DBPASS=... để tạo user DB}"
    sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DBPASS';"
  fi
  sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 \
    || sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
else
  echo "   (bỏ qua tạo DB — không có psql/sudo; đảm bảo DB đã tồn tại)"
fi

echo "==> [3/5] Đảm bảo .env"
if [ ! -f .env ]; then
  : "${DBPASS:?Thiếu .env — truyền DBPASS=... (và PIN=...) để tự tạo}"
  cat > .env <<EOF
DATABASE_URL="postgresql://$DB_USER:$DBPASS@localhost:5432/$DB_NAME"
APP_PIN="${PIN:-246810}"
SESSION_SECRET="$(openssl rand -base64 48)"
EOF
  chmod 600 .env
  echo "   Đã tạo .env (nhớ đổi APP_PIN nếu cần)"
fi

echo "==> [4/5] Cài deps + tạo bảng + build"
npm ci
npx prisma db push
npm run build

echo "==> [5/5] (Re)start PM2 ở cổng $APP_PORT"
if pm2 describe "$NAME" >/dev/null 2>&1; then
  pm2 reload "$NAME" --update-env
else
  PORT="$APP_PORT" pm2 start node_modules/next/dist/bin/next \
    --name "$NAME" --cwd "$APP_DIR" -- start -p "$APP_PORT"
fi
pm2 save

echo "==> Xong! App chạy nội bộ ở http://127.0.0.1:$APP_PORT"
