/** The page policy (SEC-073). Scripts need the per-request nonce; the only other origin is the chat socket's. */
export function contentSecurityPolicy({
  nonce,
  apiBase,
  development,
}: {
  nonce: string;
  apiBase: string | undefined;
  development: boolean;
}): string {
  const connect = ["'self'"];
  if (apiBase) {
    const api = new URL(apiBase).origin;
    // REST is same-origin (proxied). Only the chat socket goes to the backend (http -> ws).
    connect.push(api.replace(/^http/, "ws"));
  }
  return [
    "default-src 'self'",
    // React needs eval for its development error overlay only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    // The notification worker (public/sw.js); script-src's 'strict-dynamic' would block it.
    "worker-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src ${connect.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
