import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
