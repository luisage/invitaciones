import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las pruebas E2E compilan en su propia carpeta (playwright.config.ts) para no pisar el build
  // de desarrollo ni el de producción.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    agentFeedback: true,
    serverActions: {
      // La importación de Excel envía el archivo .xlsx (máx. 2 MB) a una Server Action.
      bodySizeLimit: "2mb",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Vista previa y links personalizados: privados y fuera de buscadores (HU-35, contracts/rutas.md).
  async headers() {
    const privada = [
      { key: "Cache-Control", value: "private, no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    return [
      { source: "/i/:slug", headers: privada },
      { source: "/i/:slug/:token", headers: privada },
    ];
  },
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
