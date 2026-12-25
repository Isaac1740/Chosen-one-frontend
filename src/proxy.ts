import { NextResponse, type NextRequest } from "next/server";
import { contentSecurityPolicy } from "@/lib/csp";

/**
 * A Content-Security-Policy with a fresh nonce per page request (SEC-073). Next.js reads the
 * nonce from the request header and puts it on its own inline scripts, which is why the root
 * layout renders dynamically. The other security headers are in next.config.ts.
 */
export function proxy(request: NextRequest) {
  const policy = contentSecurityPolicy({
    nonce: btoa(crypto.randomUUID()),
    apiBase: process.env.NEXT_PUBLIC_API_BASE_URL,
    development: process.env.NODE_ENV === "development",
  });
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
