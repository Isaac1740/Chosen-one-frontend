/**
 * The only way the app talks to the backend (D-18, D-19).
 *
 * Requests go to this origin and `next.config.ts` forwards them to the backend, so the auth
 * cookies are first-party. Safari drops them when the browser calls another site directly.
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
  const { body, headers, ...init } = options;
  delete init.skipAuthRefresh;
  delete init.redirectOnUnauthorized;
  const method = (init.method ?? "GET").toUpperCase();
  const requestHeaders = new Headers(headers);
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  if (UNSAFE_METHODS.has(method)) requestHeaders.set(CSRF_HEADER, CSRF_HEADER_VALUE);

  try {
    return await fetch(path, {
      ...init,
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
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
export function refreshSession(): Promise<boolean> {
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
  resetPassword: (token: string, password: string) =>
    apiFetch<{ status: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: { token, password },
      skipAuthRefresh: true,
    }),
};

// The schema types these as plain strings; the backend constrains them (ROLE-001, FR-300).
export type TaskStatus = Schemas["StatusChange"]["status"];
export type OpenStatus = Exclude<TaskStatus, "submitted">;
export type Task = Omit<Schemas["TaskOut"], "status"> & { status: TaskStatus };
export type TaskCreate = Schemas["TaskCreate"];
export type TaskUpdate = Schemas["TaskUpdate"];
export type ManagedUser = Omit<Schemas["AdminUserOut"], "role"> & { role: Role };
export type Invitation = Omit<Schemas["InvitationOut"], "user"> & { user: ManagedUser };
export type Client = Schemas["ClientOut"];
export type HistoryEvent = Schemas["HistoryOut"];

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
}

export interface AdminTaskFilters {
  date?: string;
  status?: OpenStatus;
  employee_id?: string;
  client_id?: string;
  search?: string;
  deleted?: boolean;
}

export interface SubmittedParams {
  page?: number;
  page_size?: number;
  /** Ignored by the backend for employees. */
  employee_id?: string;
  client_id?: string;
}

/** Builds a query string, leaving out empty and false values. */
export function query(params: object): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== false) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

const id = encodeURIComponent;

export const users = {
  list: () => apiFetch<ManagedUser[]>("/api/v1/users"),
  invite: (name: string, email: string) =>
    apiFetch<Invitation>("/api/v1/users/invite", { method: "POST", body: { name, email } }),
  resendInvitation: (userId: string) =>
    apiFetch<Invitation>(`/api/v1/users/${id(userId)}/resend-invitation`, { method: "POST" }),
  revokeInvitation: (userId: string) =>
    apiFetch<void>(`/api/v1/users/${id(userId)}/invitation`, { method: "DELETE" }),
  /** A one-time link for an employee who forgot their password. */
  resetPasswordLink: (userId: string) =>
    apiFetch<Invitation>(`/api/v1/users/${id(userId)}/reset-password`, { method: "POST" }),
  deactivate: (userId: string) =>
    apiFetch<ManagedUser>(`/api/v1/users/${id(userId)}/deactivate`, { method: "POST" }),
  reactivate: (userId: string) =>
    apiFetch<ManagedUser>(`/api/v1/users/${id(userId)}/reactivate`, { method: "POST" }),
};

export const tasks = {
  create: (body: TaskCreate) => apiFetch<Task>("/api/v1/tasks", { method: "POST", body }),
  /** Non-status fields; send only what changed. */
  update: (taskId: string, body: TaskUpdate) =>
    apiFetch<Task>(`/api/v1/tasks/${id(taskId)}`, { method: "PATCH", body }),
  softDelete: (taskId: string) =>
    apiFetch<void>(`/api/v1/tasks/${id(taskId)}`, { method: "DELETE" }),
  restore: (taskId: string) =>
    apiFetch<Task>(`/api/v1/tasks/${id(taskId)}/restore`, { method: "POST" }),
  changeStatus: (taskId: string, status: TaskStatus) =>
    apiFetch<Task>(`/api/v1/tasks/${id(taskId)}/status`, { method: "POST", body: { status } }),
  get: (taskId: string) => apiFetch<Task>(`/api/v1/tasks/${id(taskId)}`),
  /** Newest first. */
  getHistory: (taskId: string, page = 1, pageSize = 100) =>
    apiFetch<Page<HistoryEvent>>(
      `/api/v1/tasks/${id(taskId)}/history${query({ page, page_size: pageSize })}`,
    ),
};

export const dashboard = {
  adminTasks: (filters: AdminTaskFilters = {}) =>
    apiFetch<Task[]>(`/api/v1/dashboard/tasks${query(filters)}`),
  /** Without a date: every unsubmitted task. With one: that exact date only. */
  myTasks: (date?: string) => apiFetch<Task[]>(`/api/v1/dashboard/my-tasks${query({ date })}`),
};

export const submitted = {
  list: (params: SubmittedParams = {}) =>
    apiFetch<Page<Task>>(`/api/v1/submitted-tasks${query(params)}`),
};

export const clients = {
  list: (activeOnly = false) =>
    apiFetch<Client[]>(`/api/v1/clients${query({ active_only: activeOnly })}`),
  create: (body: Schemas["ClientCreate"]) =>
    apiFetch<Client>("/api/v1/clients", { method: "POST", body }),
  update: (clientId: string, body: Schemas["ClientUpdate"]) =>
    apiFetch<Client>(`/api/v1/clients/${id(clientId)}`, { method: "PATCH", body }),
};

// Money is sent and received as decimal strings, never as JS numbers (API-003).
export type BillingRecord = Schemas["BillingOut"];
export type BillingRow = Schemas["BillingMonthRow"];
export interface BillingCreate {
  client_id: string;
  /** YYYY-MM-01 */
  billing_month: string;
  expected_amount: string;
  received_amount?: string;
  notes?: string | null;
}
export type BillingUpdate = Partial<
  Pick<BillingCreate, "expected_amount" | "received_amount" | "notes">
>;

export const billing = {
  month: (month: string) => apiFetch<BillingRow[]>(`/api/v1/billing${query({ month })}`),
  create: (body: BillingCreate) =>
    apiFetch<BillingRecord>("/api/v1/billing", { method: "POST", body }),
  update: (billingId: string, body: BillingUpdate) =>
    apiFetch<BillingRecord>(`/api/v1/billing/${id(billingId)}`, { method: "PATCH", body }),
};

export const push = {
  /** `null` when the server has notifications turned off. */
  key: () => apiFetch<{ public_key: string | null }>("/api/v1/push/key"),
  subscribe: (subscription: PushSubscriptionJSON) =>
    apiFetch<void>("/api/v1/push/subscriptions", { method: "POST", body: subscription }),
};

/** A history item as REST sends it; `lib/ws.ts` converts it to the app's ChatMessage. */
export type RestChatMessage = Schemas["ChatMessageOut"];
export type RestReaction = Schemas["ReactionOut"];

export const chat = {
  /** Newest first. Pass `next_cursor` back for the next older page. */
  messages: (cursor?: string, limit?: number) =>
    apiFetch<Schemas["ChatHistoryPage"]>(`/api/v1/chat/messages${query({ cursor, limit })}`),
  /** `null` removes the caller's reaction. */
  react: (messageId: string, emoji: string | null) =>
    apiFetch<RestReaction[]>(`/api/v1/chat/messages/${messageId}/reaction`, {
      method: "POST",
      body: { emoji } satisfies Schemas["ReactionIn"],
    }),
  unreadCount: () => apiFetch<number>("/api/v1/chat/unread-count"),
  markRead: () => apiFetch<number>("/api/v1/chat/read", { method: "POST" }),
  /** Single-use, short-lived: authenticates one chat socket. */
  wsTicket: () => apiFetch<Schemas["WsTicketOut"]>("/api/v1/chat/ws-ticket", { method: "POST" }),
};
