import type { NextConfig } from "next";

/**
 * GITHUB_PAGES=true 로 빌드하면 GitHub Pages용 정적 사이트(out/)를 만든다.
 * 주소: https://ch22ze-6.github.io/ViblePOV/
 * 정적 내보내기는 Cache Components·Partial Prefetching을 지원하지 않아 Pages 빌드에서만 끈다.
 */
const isPages = process.env.GITHUB_PAGES === "true";
const basePath = isPages ? "/ViblePOV" : "";

const nextConfig: NextConfig = {
  cacheComponents: !isPages,
  partialPrefetching: !isPages,
  ...(isPages && {
    output: "export",
    basePath,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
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
