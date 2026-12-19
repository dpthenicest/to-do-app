import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This app renders every page from the signed-in session (cookies + database),
  // so classic dynamic rendering is used instead of the Cache Components prerender path.
  cacheComponents: false,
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
