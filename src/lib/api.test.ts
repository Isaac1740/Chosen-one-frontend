import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch, auth, setUnauthorizedHandler } from "@/lib/api";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const unauthorized = () =>
  json(401, { code: "unauthorized", message: "Authentication required.", details: [] });

const fetchMock = vi.fn<typeof fetch>();
const onUnauthorized = vi.fn();
const paths = () => fetchMock.mock.calls.map(([url]) => String(url));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  setUnauthorizedHandler(onUnauthorized);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  setUnauthorizedHandler(null);
});

describe("apiFetch", () => {
  it("refreshes once on 401 and retries the request", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(json(200, {}))
      .mockResolvedValueOnce(json(200, { ok: true }));

    await expect(apiFetch("/thing")).resolves.toEqual({ ok: true });
    expect(paths()).toEqual(["/thing", "/api/v1/auth/refresh", "/thing"]);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("gives up after one refresh and reports the lost session", async () => {
    fetchMock.mockImplementation(async () => unauthorized());

    await expect(apiFetch("/thing")).rejects.toMatchObject({ status: 401 });
    expect(paths()).toEqual(["/thing", "/api/v1/auth/refresh"]);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("does not loop when the retry is still 401", async () => {
    fetchMock
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(json(200, {}))
      .mockResolvedValueOnce(unauthorized());

    await expect(apiFetch("/thing")).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("shares one refresh between concurrent requests", async () => {
    let refreshed = false;
    fetchMock.mockImplementation(async (url) => {
      if (String(url).endsWith("/refresh")) {
        refreshed = true;
        return json(200, {});
      }
      return refreshed ? json(200, {}) : unauthorized();
    });

    await Promise.all([apiFetch("/a"), apiFetch("/b")]);
    expect(paths().filter((path) => path.endsWith("/refresh"))).toHaveLength(1);
  });

  it("stays on this origin, so the cookies are first-party", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.com");
    fetchMock.mockImplementation(async () => json(200, {}));

    await auth.me();
    expect(paths()).toEqual(["/api/v1/auth/me"]);
    vi.unstubAllEnvs();
  });

  it("does not refresh when login is rejected", async () => {
    fetchMock.mockResolvedValueOnce(
      json(401, { code: "invalid_credentials", message: "Invalid email or password." }),
    );

    await expect(auth.login("a@b.co", "x")).rejects.toMatchObject({
      code: "invalid_credentials",
      message: "Invalid email or password.",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends cookies always and the CSRF header on unsafe methods only", async () => {
    fetchMock.mockImplementation(async () => json(200, {}));

    await apiFetch("/a");
    await apiFetch("/a", { method: "delete" });

    const [get, del] = fetchMock.mock.calls.map(([, init]) => init!);
    expect(get.credentials).toBe("same-origin");
    expect(del.credentials).toBe("same-origin");
    expect(new Headers(get.headers).has("X-CSRF-Intent")).toBe(false);
    expect(new Headers(del.headers).get("X-CSRF-Intent")).toBe("1");
  });
});
