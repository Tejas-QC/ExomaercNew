import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  devIndicators: false,
  reactCompiler: true,

  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      ...["/images/**", "/uploads/customer-profile-images/**", "/uploads/catalog-media/**"].map((pathname) => ({
        protocol: process.env.NEXT_PUBLIC_IMG_PROTOCOL as "http" | "https",
        hostname: process.env.NEXT_PUBLIC_IMG_HOST!,
        ...(process.env.NEXT_PUBLIC_IMG_PORT
          ? { port: process.env.NEXT_PUBLIC_IMG_PORT }
          : {}),
        pathname,
      })),
      {
        protocol: "https",
        hostname: "pvsaycvaffsobhrsduvh.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
