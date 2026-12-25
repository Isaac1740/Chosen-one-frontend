/** The page policy (SEC-073). Scripts need the per-request nonce; the only other origin is the API. */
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
    // REST, and the chat socket on the same host (http -> ws, https -> wss).
    connect.push(api, api.replace(/^http/, "ws"));
  }
  return [
    "default-src 'self'",
    // React needs eval for its development error overlay only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src ${connect.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
