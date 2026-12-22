import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server-only packages that must not be bundled by webpack/turbopack:
  // Prisma ships a native engine; react-pdf renders via Node APIs.
  serverExternalPackages: ["@prisma/client", "prisma", "@react-pdf/renderer"],
};

export default nextConfig;
