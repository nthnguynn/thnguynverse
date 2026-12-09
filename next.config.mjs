/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      // Cho phép upload file tới ~15MB qua server action
      bodySizeLimit: "15mb",
    },
  },
};

export default nextConfig;
