import type { NextConfig } from "next";

const MAINTENANCE_MODE = process.env.MAINTENANCE_MODE === "true";
// Covers are served by the backend, so the image optimizer must allow its host.
const API_HOST = new URL(process.env.NEXT_PUBLIC_API_URL || "https://hub.lightnovel.vn").hostname;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: API_HOST,
      },
      {
        protocol: "http",
        hostname: "localhost",
      },
    ],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  async rewrites() {
    if (!MAINTENANCE_MODE) return [];
    return {
      beforeFiles: [
        { source: "/", destination: "/maintenance" },
        {
          source: "/((?!maintenance|_next|api|.*\\.).*)",
          destination: "/maintenance",
        },
      ],
    };
  },
};

export default nextConfig;
