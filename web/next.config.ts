import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

/** Allow every image host used in the catalog (real RE exports link to their own CDN). */
function catalogImageHosts(): string[] {
  try {
    const products = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "products.json"), "utf8")) as { images: string[] }[];
    return [...new Set(products.flatMap((p) => p.images).filter((u) => u.startsWith("https://")).map((u) => new URL(u).hostname))];
  } catch {
    return [];
  }
}

// The canonical demo data lives in ../data (shared with the Python tools), so the
// repo root is the Turbopack / tracing root. Cloud Run builds from the repo root.
const repoRoot = path.join(__dirname, "..");

const nextConfig: NextConfig = {
  // Cloud Run: ship only the traced runtime files (.next/standalone/web/server.js)
  output: "standalone",
  outputFileTracingRoot: repoRoot,
  cacheComponents: true,
  images: { remotePatterns: catalogImageHosts().map((hostname) => ({ protocol: "https" as const, hostname })) },
  partialPrefetching: true,
  turbopack: {
    root: repoRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
