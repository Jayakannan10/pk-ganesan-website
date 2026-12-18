import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Hostnames only (no https:// or port). Add your exact ngrok host if needed.
  allowedDevOrigins: [
    "trapeze-everybody-nurture.ngrok-free.dev"
    // "your-subdomain.ngrok-free.app",
  ],
};

export default nextConfig;
