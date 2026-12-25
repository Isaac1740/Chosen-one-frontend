"use client";

/**
 * Current-user context. Everything role-based here is a convenience only (UI-003, UI-004):
 * the backend decides what each request may do.
 */
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ApiError, auth, setUnauthorizedHandler, type User } from "@/lib/api";

/** Why there is no user, so the login page can explain it (UI-023). */
export type SignedOutReason = "signed-out" | "session-ended" | "sign-in-required";

interface AuthContextValue {
  user: User | null;
  /** True until the first current-user check settles. */
  loading: boolean;
  /** Set when the current user could not be checked (server unreachable, 5xx). */
  error: ApiError | null;
  signedOutReason: SignedOutReason;
  isAdmin: boolean;
  isEmployee: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  /** Re-reads the current user (refreshing the access token once if it has expired). */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// A boolean marker, never a token (SEC-003). It lets a reload after the session was revoked
// say "your session has ended" instead of a bare sign-in prompt.
const SESSION_MARKER = "tco.signed-in";

function setMarker(signedIn: boolean): void {
  try {
    if (signedIn) sessionStorage.setItem(SESSION_MARKER, "1");
    else sessionStorage.removeItem(SESSION_MARKER);
  } catch {
    // Storage can be blocked; only the wording of one message depends on it.
  }
}

function hasMarker(): boolean {
  try {
    return sessionStorage.getItem(SESSION_MARKER) === "1";
  } catch {
    return false;
  }
}

function toApiError(cause: unknown): ApiError {
  return cause instanceof ApiError
    ? cause
    : new ApiError(0, "client_error", "Something went wrong. Please try again.");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [signedOutReason, setSignedOutReason] = useState<SignedOutReason>("sign-in-required");
  // Bumped by login, logout and session loss so a slower current-user check cannot undo them.
  const generation = useRef(0);

  const signedIn = useCallback((next: User) => {
    setMarker(true);
    setUser(next);
    setError(null);
  }, []);

  const signedOut = useCallback((reason: SignedOutReason) => {
    generation.current += 1;
    setMarker(false);
    setSignedOutReason(reason);
    setUser(null);
    setError(null);
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    const started = generation.current;
    try {
      const next = await auth.me({ redirectOnUnauthorized: false });
      if (started !== generation.current) return;
      signedIn(next);
    } catch (cause) {
      if (started !== generation.current) return;
      const failure = toApiError(cause);
      if (failure.status === 401) signedOut(hasMarker() ? "session-ended" : "sign-in-required");
      else setError(failure);
    } finally {
      if (started === generation.current) setLoading(false);
    }
  }, [signedIn, signedOut]);

  useEffect(() => {
    setUnauthorizedHandler(() => signedOut("session-ended"));
    return () => setUnauthorizedHandler(null);
  }, [signedOut]);

  useEffect(() => {
    // State is only set after the request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const next = await auth.login(email, password);
      generation.current += 1;
      signedIn(next);
      setLoading(false);
      return next;
    },
    [signedIn],
  );

  const logout = useCallback(async () => {
    try {
      await auth.logout();
    } catch (cause) {
      // The cookies are HTTP-only, so only the backend can clear them. If it did not answer,
      // the user is still signed in and must be told. A 401 means the session is already over.
      if (!(cause instanceof ApiError && cause.status === 401)) throw cause;
    }
    // Phase 8: close the chat WebSocket here.
    signedOut("signed-out");
    router.replace("/login");
  }, [router, signedOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      error,
      signedOutReason,
      isAdmin: user?.role === "admin",
      isEmployee: user?.role === "employee",
      login,
      logout,
      refresh,
    }),
    [user, loading, error, signedOutReason, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>.");
  return context;
}

export function useCurrentUser(): User | null {
  return useAuth().user;
}
