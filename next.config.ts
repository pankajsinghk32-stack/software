import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep server-only packages external from client bundles
  serverExternalPackages: ["pg", "bcryptjs"],
};

export default nextConfig;
