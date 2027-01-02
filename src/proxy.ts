import { NextResponse, type NextRequest } from "next/server";
import { contentSecurityPolicy } from "@/lib/csp";

/**
 * On its way to the backend (the rewrite in next.config.ts), tell it who is really calling, for
 * the login rate limit. The backend believes the address only with the shared secret. Anything
 * the browser sent in these headers is dropped. `x-real-ip` is set by Vercel and cannot be forged
 * there; elsewhere it could be, so it is not used.
 */
function forwardToApi(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("x-proxy-secret");
  headers.delete("x-client-ip");
  const secret = process.env.PROXY_SHARED_SECRET;
  const ip = request.headers.get("x-real-ip");
  if (process.env.VERCEL && secret && ip) {
    headers.set("x-proxy-secret", secret);
    headers.set("x-client-ip", ip);
  }
  return NextResponse.next({ request: { headers } });
}

/**
 * A Content-Security-Policy with a fresh nonce per page request (SEC-073). Next.js reads the
 * nonce from the request header and puts it on its own inline scripts, which is why the root
 * layout renders dynamically. The other security headers are in next.config.ts.
 */
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.toLowerCase().startsWith("/api/")) return forwardToApi(request);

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
    "/api/v1/:path*",
    {
      source: "/((?!api/|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
