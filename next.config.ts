import type { NextConfig } from "next"
import { SITE_URL } from "./config/site"

const nextConfig: NextConfig = {
  images: {
    // 产品图是平涂的大色块，压得太狠会花
    qualities: [75, 85],
    minimumCacheTTL: 31536000,
  },

  // 英文不带前缀：/products 其实是 /en/products
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/", destination: "/en" },
        { source: "/:path((?!(?:en|ms|zh)(?:/|$)|api/).+)", destination: "/en/:path" },
      ],
      fallback: [],
    }
  },

  async redirects() {
    return [
      // 用 http:// 打开正式网址的人转到 https://。隧道把原来的协议写在 x-forwarded-proto 里
      {
        source: "/:path*",
        has: [
          { type: "host", value: new URL(SITE_URL).host },
          { type: "header", key: "x-forwarded-proto", value: "http" },
        ],
        destination: `${SITE_URL}/:path*`,
        permanent: true,
      },
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
      // 旧网站的产品地址
      { source: "/order/cards", destination: "/products/business-cards", permanent: true },
      { source: "/order/rollup", destination: "/products/roll-up-standees", permanent: true },
      { source: "/order/a4", destination: "/products/a4-flyers", permanent: true },
      { source: "/order/posters", destination: "/products/a2-posters", permanent: true },
      { source: "/order/stickers", destination: "/products/stickers", permanent: true },
      { source: "/order/angpao", destination: "/products/red-packets", permanent: true },
      { source: "/order/sampul-raya", destination: "/products/raya-packets", permanent: true },
    ]
  },

  // 字体文件名里有内容指纹，可以放心存一年
  async headers() {
    return [
      {
        source: "/fonts/:file*.(woff|woff2)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ]
  },
}

export default nextConfig
