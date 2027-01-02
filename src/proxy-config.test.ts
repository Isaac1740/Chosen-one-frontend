import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";

afterEach(() => vi.unstubAllEnvs());

describe("API proxy configuration", () => {
  it("forwards /api/v1 to the backend origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.com/");
    await expect(nextConfig.rewrites!()).resolves.toEqual([
      { source: "/api/v1/:path*", destination: "https://api.example.com/api/v1/:path*" },
    ]);
  });

  it("fails the build when the backend is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    await expect(nextConfig.rewrites!()).rejects.toThrow("NEXT_PUBLIC_API_BASE_URL");
  });

  it("forbids caching of API responses", async () => {
    const rules = await nextConfig.headers!();
    const api = rules.find((rule) => rule.source === "/api/v1/:path*")!;
    expect(api.headers).toContainEqual({ key: "Cache-Control", value: "no-store" });
    expect(api.headers).toContainEqual({ key: "x-vercel-enable-rewrite-caching", value: "0" });
  });
});
