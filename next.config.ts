import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    serverActions: {
      // La importación de Excel envía el archivo .xlsx (máx. 2 MB) a una Server Action.
      bodySizeLimit: "2mb",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Los archivos multimedia viven en Cloudinary (principio III).
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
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
