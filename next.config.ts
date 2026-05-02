import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep web-push as a server package because it depends on Node.js APIs.
  serverExternalPackages: ["web-push"],
};

export default nextConfig;
