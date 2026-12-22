/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["mongoose", "ioredis", "redis"],
  turbopack: { root: process.cwd() },
};

export default nextConfig;
