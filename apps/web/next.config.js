// Pages that moved under /app when the site root became the marketing site (2027-01-01).
const MOVED_TO_APP = ["sign-in", "sign-up", "join", "forgot-password", "reset-password", "create-account"];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Workspace packages ship TypeScript source; let Next compile them.
  transpilePackages: ["@repo/shared"],
  // Keep old links working. Temporary (307) while the site structure is still settling.
  redirects() {
    return [
      ...MOVED_TO_APP.map((page) => ({ source: `/${page}`, destination: `/app/${page}`, permanent: false })),
      { source: "/tournaments/:path*", destination: "/app/tournaments/:path*", permanent: false },
      { source: "/welcome", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
