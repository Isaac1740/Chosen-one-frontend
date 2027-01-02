"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { PasswordField } from "@/components/ui/PasswordField";
import { LoadingState } from "@/components/ui/LoadingState";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const NOTICES: Record<string, string> = {
  "password-set": "Password set, please log in.",
  "session-ended":
    "Your session has ended. Please sign in again. If you cannot, contact your admin.",
  "sign-in-required": "Please sign in to continue.",
};

export function LoginForm() {
  const router = useRouter();
  const notice = useSearchParams().get("notice") ?? "";
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // After accepting an invitation the form is always shown, even if this browser already holds
  // someone else's session (an admin trying out the link): there is no auto-login (OQ-22).
  const justSetPassword = notice === "password-set";
  const redirecting = !!user && !justSetPassword;

  useEffect(() => {
    if (redirecting) router.replace("/dashboard");
  }, [redirecting, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const missing = {
      email: email.trim() ? undefined : "Enter your email.",
      password: password ? undefined : "Enter your password.",
    };
    setFieldErrors(missing);
    setError(null);
    if (missing.email || missing.password) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
    } catch (cause) {
      // The backend's login message is deliberately generic (SEC-021): show it unchanged.
      setError(cause instanceof ApiError ? cause.message : "Something went wrong.");
      if (cause instanceof ApiError && cause.status === 429) {
        setEmail("");
        setPassword("");
      }
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState />;
  if (redirecting) return <LoadingState label="Opening your dashboard…" />;

  return (
    // method="post" keeps the password out of the URL if the form ever submits natively.
    <form method="post" onSubmit={handleSubmit} noValidate className="grid gap-4">
      <h1 className="text-xl font-semibold">Sign in</h1>
      {Object.hasOwn(NOTICES, notice) && !error && <Alert tone="info">{NOTICES[notice]}</Alert>}
      {user && (
        <p className="text-xs text-muted">
          This browser is signed in as {user.name}. Signing in here replaces that session.
        </p>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      <FormField
        label="Email"
        type="email"
        name="email"
        autoComplete="username"
        required
        maxLength={255}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email}
      />
      <PasswordField
        label="Password"
        name="password"
        autoComplete="current-password"
        required
        maxLength={128}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password}
      />
      <Button type="submit" disabled={submitting}>
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-xs text-muted">
        Forgot your password? Ask your admin for a reset link.
      </p>
    </form>
  );
}
