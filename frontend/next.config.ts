import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The workspace lives inside a OneDrive-backed folder; pin Turbopack's root
  // to the frontend so it never walks up looking for a stray package-lock.json.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
