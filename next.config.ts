import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep server-only and Prisma packages external from client/chunk bundles
  serverExternalPackages: ["pg", "bcryptjs", "@prisma/client", "@prisma/adapter-pg"],
};

export default nextConfig;
