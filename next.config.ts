import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // NOTE: removed `turbopack: { root: __dirname }` for OpenNext/Cloudflare:
  // OpenNext imports this config as ESM where __dirname is undefined.
  images: {
    // Cloudflare Workers has no Next.js image optimizer. The custom
    // loader resizes via Sanity's CDN instead (see src/lib/imageLoader.ts).
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
    formats: ["image/webp", "image/avif"],
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "www.google.com",
      },
      {
        protocol: "https",
        hostname: "www.facebook.com",
      },
      {
        protocol: "https",
        hostname: "www.gstatic.com",
      },
      {
        protocol: "https",
        hostname: "static.xx.fbcdn.net",
      },
    ],
  },
  // experimental: {
  typedRoutes: true, // Enable typed routes for better type safety
  // optimizePackageImports: ["react-icons", "@heroicons/react"], // Optimize imports
  // },
  // swcMinify: true, // Enable SWC minification for better performance
  compiler: {
    // Enables the styled-components SWC transform
    styledComponents: true,
  },
  async redirects() {
    return [
      // PDF library merged into the unified "All Novels" page.
      { source: "/pdf", destination: "/novel", permanent: true },
      // Duplicate PDF pages consolidated into their novel pages (same book,
      // same PDF file): one primary page per novel for readers and AdSense.
      {
        source: "/pdf/qurban-complete-pdf-novel-by-huma-qureshi",
        destination: "/novel/bheegi-si-hawa-ho-tum-qurban-online-reading",
        permanent: true,
      },
      {
        source: "/download/qurban-complete-pdf-novel-by-huma-qureshi",
        destination: "/download/bheegi-si-hawa-ho-tum-qurban-online-reading",
        permanent: true,
      },
      {
        source: "/pdf/rebellious-love-complete-pdf-novel",
        destination: "/novel/rebellious-love-episodic-novel",
        permanent: true,
      },
      {
        source: "/download/rebellious-love-complete-pdf-novel",
        destination: "/download/rebellious-love-episodic-novel",
        permanent: true,
      },
      {
        source: "/pdf/mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link",
        destination:
          "/novel/mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading",
        permanent: true,
      },
      {
        source: "/download/mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link",
        destination:
          "/download/mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        // Apply these headers to all routes in your application
        source: "/(.*)",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
