// Cấu hình PM2 cho thnguynverse (chạy production trên Debian)
// Dùng: PORT=3010 pm2 start ecosystem.config.cjs   (đổi cổng nếu 3000 bận)
const port = process.env.PORT || "3000";

module.exports = {
  apps: [
    {
      name: "thnguynverse",
      // Chạy trực tiếp binary của Next (ổn định hơn gọi qua npm)
      script: "node_modules/next/dist/bin/next",
      args: `start -p ${port}`,
      cwd: __dirname,
      interpreter: "node",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "500M",
      env: {
        NODE_ENV: "production",
        PORT: port,
      },
    },
  ],
};
