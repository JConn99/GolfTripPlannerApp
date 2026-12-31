/** @type {import('next').NextConfig} */
const nextConfig = {
  // Workspace packages ship TypeScript source; let Next compile them.
  transpilePackages: ["@repo/shared"],
};

export default nextConfig;
