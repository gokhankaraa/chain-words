import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Kelime listesi çalışma anında fs ile okunur; Vercel fonksiyon paketine dahil edilsin.
  outputFileTracingIncludes: {
    "/api/**/*": ["./data/words_tr.txt"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
