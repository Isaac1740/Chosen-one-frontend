import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@/lib/csp";

describe("content security policy", () => {
  it("allows only itself and the API's socket, and nothing loose for scripts in production", () => {
    const policy = contentSecurityPolicy({
      nonce: "abc",
      apiBase: "https://api.example.com/",
      development: false,
    });
    expect(policy).toContain("connect-src 'self' wss://api.example.com;");
    expect(policy).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic';");
    expect(policy).not.toContain("unsafe-eval");
    expect(policy).toContain("frame-ancestors 'none'");
  });
});
