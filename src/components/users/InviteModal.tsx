"use client";

import { useState, type FormEvent } from "react";
import { InvitationLink } from "@/components/users/InvitationLink";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { users, type Invitation } from "@/lib/api";
import { toApiError } from "@/lib/errors";

export function InviteModal({
  onClose,
  onInvited,
}: {
  onClose: () => void;
  onInvited: () => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const invalid = {
      name: name.trim() ? undefined : "Enter a name.",
      email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : "Enter a valid email address.",
    };
    setErrors(invalid);
    setFormError(null);
    if (invalid.name || invalid.email) return;

    setSaving(true);
    try {
      setInvitation(await users.invite(name.trim(), email.trim()));
      onInvited();
    } catch (cause) {
      const failure = toApiError(cause);
      const field = (key: string) => failure.details.find((d) => d.field === key)?.message;
      const fields = {
        name: field("name"),
        email: failure.code === "email_in_use" ? failure.message : field("email"),
      };
      setErrors(fields);
      if (!fields.name && !fields.email) setFormError(failure.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={invitation ? "Invitation created" : "Invite employee"} onClose={onClose}>
      {invitation ? (
        <div className="grid gap-4">
          <InvitationLink invitation={invitation} />
          <div className="flex justify-end border-t border-line pt-4">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : (
        <form method="post" onSubmit={handleSubmit} noValidate className="grid gap-4">
          {formError && <Alert tone="error">{formError}</Alert>}
          <FormField
            label="Name"
            required
            maxLength={100}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
          <FormField
            label="Email"
            type="email"
            required
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
          />
          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating…" : "Create invitation"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
