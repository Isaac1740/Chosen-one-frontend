"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { ApiError, auth } from "@/lib/api";

// Mirrors the backend policy (plan D-08) for usability only; the backend is authoritative.
const MIN_LENGTH = 5;
const MAX_LENGTH = 128;

export function AcceptInvitationForm({
  token,
  reset,
}: {
  token: string;
  /** Replacing a forgotten password instead of setting the first one. */
  reset?: boolean;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirmation?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // Count code points, as the backend does.
    const length = [...password].length;
    const invalid = {
      password:
        length < MIN_LENGTH || length > MAX_LENGTH
          ? `Use ${MIN_LENGTH} to ${MAX_LENGTH} characters.`
          : undefined,
      confirmation: password === confirmation ? undefined : "The passwords do not match.",
    };
    setFieldErrors(invalid);
    setError(null);
    if (invalid.password || invalid.confirmation) return;

    setSubmitting(true);
    try {
      await (reset ? auth.resetPassword : auth.acceptInvitation)(token, password);
      router.replace("/login?notice=password-set");
    } catch (cause) {
      const failure = cause instanceof ApiError ? cause : null;
      const rejected = failure?.details.find((detail) => detail.field === "password");
      if (rejected) setFieldErrors({ password: rejected.message });
      // Expired, used, revoked and unknown links share one backend message (FR-204).
      else setError(failure?.message ?? "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="grid gap-4">
      <h1 className="text-xl font-semibold">
        {reset ? "Choose a new password" : "Set your password"}
      </h1>
      {error && <Alert tone="error">{error}</Alert>}
      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        required
        help={`${MIN_LENGTH} to ${MAX_LENGTH} characters.`}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password}
      />
      <PasswordField
        label="Confirm password"
        name="confirmation"
        autoComplete="new-password"
        required
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        error={fieldErrors.confirmation}
      />
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving…" : "Set password"}
      </Button>
    </form>
  );
}
