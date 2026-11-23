import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloud Run: ship only the traced runtime files (.next/standalone/server.js)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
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
