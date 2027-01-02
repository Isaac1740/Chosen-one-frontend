import type { NextConfig } from "next";

/** The browser calls `/api/v1/*` on this origin, so the auth cookies are first-party (Safari). */
function backendOrigin(): string {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_API_BASE_URL is not set (see .env.example).");
  return new URL(base).origin;
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${backendOrigin()}/api/v1/:path*` }];
  },
  // SEC-073. The Content-Security-Policy needs a per-request nonce, so it is set in src/proxy.ts.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      // SEC-033: the token is in this URL. A later rule wins for the same header.
      {
        source: "/accept-invitation/:token",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        source: "/reset-password/:token",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      // Private responses: never cached by the browser or by Vercel's CDN.
      {
        source: "/api/v1/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "CDN-Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
          { key: "x-vercel-enable-rewrite-caching", value: "0" },
        ],
      },
    ];
  },
  // Do not let `next dev` write agent instruction files into the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  logging: {
    // SEC-033: the invitation token is part of the path; keep it out of the dev server log.
    incomingRequests: { ignore: [/accept-invitation/, /reset-password\//] },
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
