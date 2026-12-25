/**
 * The only way the app talks to the backend (D-18, D-19: called directly, no Next.js proxy).
 *
 * Tokens live in HTTP-only cookies and are never read here (SEC-003). On a 401 the wrapper
 * refreshes once, retries the request once, and then reports the session as lost (UI-021,
 * API-021a). It never recurses.
 */
import type { components } from "@/types/api";

type Schemas = components["schemas"];

export type Role = "admin" | "employee";
/** The OpenAPI schema types `role` as a plain string; ROLE-001 allows exactly two values. */
export type User = Omit<Schemas["UserOut"], "role"> & { role: Role };

// Must match app/core/csrf.py in the backend.
export const CSRF_HEADER = "X-CSRF-Intent";
export const CSRF_HEADER_VALUE = "1";
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export interface ErrorDetail {
  field: string;
  message: string;
}

/** The backend error envelope (API-020). `status` is 0 when no response arrived. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiOptions extends Omit<RequestInit, "body" | "credentials"> {
  /** Serialised to JSON. */
  body?: unknown;
  /** Set on endpoints where a 401 is not about an expired access token. */
  skipAuthRefresh?: boolean;
  /** Set to false to handle a lost session yourself instead of being sent to /login. */
  redirectOnUnauthorized?: boolean;
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** AuthProvider registers here so a lost session is handled by client-side routing. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function handleUnauthorized(): void {
  if (unauthorizedHandler) unauthorizedHandler();
  else if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    // Fallback for when no AuthProvider is mounted, so there is no router to use.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
}

async function send(path: string, options: ApiOptions): Promise<Response> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_API_BASE_URL is not set (see .env.example).");

  const { body, headers, ...init } = options;
  delete init.skipAuthRefresh;
  delete init.redirectOnUnauthorized;
  const method = (init.method ?? "GET").toUpperCase();
  const requestHeaders = new Headers(headers);
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  if (UNSAFE_METHODS.has(method)) requestHeaders.set(CSRF_HEADER, CSRF_HEADER_VALUE);

  try {
    return await fetch(`${base.replace(/\/+$/, "")}${path}`, {
      ...init,
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError(
      0,
      "network_error",
      "Cannot reach the server. Check your connection and try again.",
    );
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const data: unknown = await response.json().catch(() => null);
  if (data && typeof data === "object" && "code" in data && "message" in data) {
    const envelope = data as { code: string; message: string; details?: ErrorDetail[] };
    return new ApiError(response.status, envelope.code, envelope.message, envelope.details ?? []);
  }
  return new ApiError(response.status, "unknown_error", "Something went wrong. Please try again.");
}

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Concurrent 401s share one refresh call. Resolves false when the session is over; any other
 * failure (network, 5xx, CSRF rejection) is thrown so it is not mistaken for a logout.
 */
function refreshSession(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    const response = await send("/api/v1/auth/refresh", { method: "POST" });
    if (response.ok) return true;
    if (response.status === 401) return false;
    throw await toApiError(response);
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  let response = await send(path, options);

  if (response.status === 401 && !options.skipAuthRefresh) {
    if (await refreshSession()) response = await send(path, options);
    if (response.status === 401 && options.redirectOnUnauthorized !== false) handleUnauthorized();
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Auth endpoints only. Phase 7 adds tasks and users; Phase 8 adds billing and chat. */
export const auth = {
  login: (email: string, password: string) =>
    apiFetch<User>("/api/v1/auth/login", {
      method: "POST",
      body: { email, password } satisfies Schemas["LoginRequest"],
      skipAuthRefresh: true,
    }),
  logout: () => apiFetch<void>("/api/v1/auth/logout", { method: "POST" }),
  me: (options: Pick<ApiOptions, "redirectOnUnauthorized"> = {}) =>
    apiFetch<User>("/api/v1/auth/me", options),
  refresh: () => apiFetch<User>("/api/v1/auth/refresh", { method: "POST", skipAuthRefresh: true }),
  acceptInvitation: (token: string, password: string) =>
    apiFetch<{ status: string }>("/api/v1/auth/accept-invitation", {
      method: "POST",
      body: { token, password } satisfies Schemas["AcceptInvitationRequest"],
      skipAuthRefresh: true,
    }),
};
