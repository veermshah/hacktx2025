import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lint style errors (mostly `any`) should not block a deploy. Run `npm run lint` for them.
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
