import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

afterEach(() => vi.unstubAllEnvs());

/** The request headers the proxy hands on to the backend (Next encodes overrides this way). */
function forwarded(headers: Record<string, string>) {
  const response = proxy(new NextRequest("https://app.test/api/v1/auth/login", { headers }));
  return (name: string) => response.headers.get(`x-middleware-request-${name}`);
}

const forged = { "x-proxy-secret": "forged", "x-client-ip": "6.6.6.6" };

describe("API requests through the proxy", () => {
  it("carry the visitor's address and the shared secret on Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("PROXY_SHARED_SECRET", "s".repeat(40));
    const header = forwarded({ ...forged, "x-real-ip": "203.0.113.5", cookie: "a=b" });
    expect(header("x-client-ip")).toBe("203.0.113.5");
    expect(header("x-proxy-secret")).toBe("s".repeat(40));
    expect(header("cookie")).toBe("a=b");
  });

  it.each([
    ["without a secret", "1", ""],
    ["off Vercel", "", "s".repeat(40)],
  ])("never pass on what the browser claimed, %s", (_, vercel, secret) => {
    vi.stubEnv("VERCEL", vercel);
    vi.stubEnv("PROXY_SHARED_SECRET", secret);
    const header = forwarded({ ...forged, "x-real-ip": "203.0.113.5" });
    expect(header("x-client-ip")).toBeNull();
    expect(header("x-proxy-secret")).toBeNull();
  });
});
