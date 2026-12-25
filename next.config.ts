import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
    ];
  },
  // Do not let `next dev` write agent instruction files into the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  logging: {
    // SEC-033: the invitation token is part of the path; keep it out of the dev server log.
    incomingRequests: { ignore: [/accept-invitation/] },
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
