// @vitest-environment jsdom
/**
 * The key flows (NFR-093), rendered against a fake backend at `fetch`, so the real API wrapper,
 * auth context and components run together.
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AcceptInvitationForm } from "@/app/(public)/accept-invitation/[token]/AcceptInvitationForm";
import { LoginForm } from "@/app/(public)/login/LoginForm";
import { ReceivedCell } from "@/components/billing/ReceivedCell";
import { AdminDashboard } from "@/components/tasks/AdminDashboard";
import { EmployeeDashboard } from "@/components/tasks/EmployeeDashboard";
import type { BillingRecord } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import { navItemsFor } from "@/lib/navigation";
import { chatSocket } from "@/lib/ws";

const replace = vi.fn();
const router = { replace, push: vi.fn() };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
}));

interface Call {
  method: string;
  path: string;
  body: unknown;
}
let calls: Call[];
/** Answers by "METHOD /path"; anything not listed is an empty list. */
let routes: Record<string, [number, unknown]>;

beforeEach(() => {
  calls = [];
  routes = {};
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test");
  vi.stubGlobal("fetch", async (input: string, init: RequestInit) => {
    const url = new URL(input, "http://app.test");
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path: url.pathname + url.search, body });
    const [status, data] = routes[`${method} ${url.pathname}`] ?? [200, []];
    return new Response(JSON.stringify(data), { status });
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const signedOut: [number, unknown] = [401, { code: "unauthorized", message: "No session." }];
const user = { id: "u1", name: "Asha", email: "asha@example.com", role: "admin" };

describe("login and invitation", () => {
  it("shows the backend's generic message, then signs in and goes to the dashboard", async () => {
    routes["GET /api/v1/auth/me"] = signedOut;
    routes["POST /api/v1/auth/refresh"] = signedOut;
    routes["POST /api/v1/auth/login"] = [401, { code: "x", message: "Invalid email or password." }];
    render(
      <AuthProvider>
        <LoginForm />
      </AuthProvider>,
    );
    await screen.findByRole("button", { name: "Sign in" });
    type(/Email/, "asha@example.com");
    type(/Password/, "wrong-password");
    click("Sign in");
    await screen.findByText("Invalid email or password.");
    expect(replace).not.toHaveBeenCalled();

    routes["POST /api/v1/auth/login"] = [200, user];
    click("Sign in");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("sets a password once both entries match, then sends the user to log in (AC-077)", async () => {
    render(<AcceptInvitationForm token="tok" />);
    type(/^Password/, "long-enough-password");
    type(/Confirm password/, "something-else-entirely");
    click("Set password");
    await screen.findByText("The passwords do not match.");
    expect(calls).toHaveLength(0);

    type(/Confirm password/, "long-enough-password");
    click("Set password");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login?notice=password-set"));
    expect(calls).toEqual([
      {
        method: "POST",
        path: "/api/v1/auth/accept-invitation",
        body: { token: "tok", password: "long-enough-password" },
      },
    ]);
  });

  it("signs out when the chat socket reports the account revoked (close code 4403)", async () => {
    routes["GET /api/v1/auth/me"] = [200, user];
    function Who() {
      const { user, signedOutReason } = useAuth();
      return <p>{user ? user.name : `nobody: ${signedOutReason}`}</p>;
    }
    render(
      <AuthProvider>
        <Who />
      </AuthProvider>,
    );
    await screen.findByText("Asha");
    chatSocket.onRevoked!();
    await screen.findByText("nobody: session-ended");
  });
});

describe("dashboards", () => {
  it("asks for the exact date picked, and for the default view when cleared (AC-032)", async () => {
    render(<EmployeeDashboard />);
    const requested = () => calls.at(-1)?.path;
    await waitFor(() => expect(requested()).toBe("/api/v1/dashboard/my-tasks"));
    type("Due date", "2026-06-15");
    await waitFor(() => expect(requested()).toBe("/api/v1/dashboard/my-tasks?date=2026-06-15"));
    click(/Clear/);
    await waitFor(() => expect(requested()).toBe("/api/v1/dashboard/my-tasks"));
  });

  it("has no 'Latest Tasks' section for admins (AC-036)", async () => {
    render(<AdminDashboard />);
    await screen.findByText("No tasks yet");
    expect(screen.queryByText(/latest tasks/i)).toBeNull();
  });

  it("offers billing to admins only, with no separate client page (AC-043, AC-044)", () => {
    const hrefs = (role: "admin" | "employee") => navItemsFor(role).map((item) => item.href);
    expect(hrefs("admin")).toContain("/payments");
    expect(hrefs("employee")).not.toContain("/payments");
    expect([...hrefs("admin"), ...hrefs("employee")]).not.toContain("/clients");
  });
});

describe("billing", () => {
  it("edits the received amount in place, sending text and using the server's answer", async () => {
    const record = { id: "b1", received_amount: "0.00" } as BillingRecord;
    const saved = { ...record, received_amount: "400.00", pending_amount: "600.00" };
    routes["PATCH /api/v1/billing/b1"] = [200, saved];
    const onSaved = vi.fn();
    render(<ReceivedCell record={record} clientName="Acme" onSaved={onSaved} />);
    click(/Edit amount received from Acme/);
    type("Amount received from Acme", "400.50.1");
    click("Save");
    await screen.findByRole("alert");
    expect(calls).toHaveLength(0);

    type("Amount received from Acme", "400");
    click("Save");
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
    expect(calls[0].body).toEqual({ received_amount: "400" });
  });
});
