"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField, TextAreaField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { clients, type Client } from "@/lib/api";
import { toApiError } from "@/lib/errors";

/** Add or edit a client. There is no separate client page (FR-130, UI-010). */
export function ClientModal({
  client,
  onClose,
  onSaved,
}: {
  client?: Client;
  onClose: () => void;
  onSaved: (saved: Client) => void;
}) {
  const [name, setName] = useState(client?.name ?? "");
  const [contact, setContact] = useState(client?.contact_details ?? "");
  const [isActive, setIsActive] = useState(client?.is_active ?? true);
  const [errors, setErrors] = useState<{ name?: string; contact_details?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const deactivating = !!client?.is_active && !isActive;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    setFormError(null);
    setErrors({});
    if (!trimmed) return setErrors({ name: "Enter a name." });
    // Destructive actions are confirmed (UI-005).
    if (deactivating && !confirming) return setConfirming(true);

    setSaving(true);
    const details = contact.trim() || null;
    try {
      const saved = client
        ? await clients.update(client.id, {
            ...(trimmed !== client.name && { name: trimmed }),
            ...(details !== client.contact_details && { contact_details: details }),
            ...(isActive !== client.is_active && { is_active: isActive }),
          })
        : await clients.create({ name: trimmed, contact_details: details });
      onSaved(saved);
      onClose();
    } catch (cause) {
      const failure = toApiError(cause);
      const field = (key: string) => failure.details.find((d) => d.field === key)?.message;
      const fields = {
        name: failure.code === "client_name_in_use" ? failure.message : field("name"),
        contact_details: field("contact_details"),
      };
      setErrors(fields);
      if (!fields.name && !fields.contact_details) setFormError(failure.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={client ? "Edit client" : "Add client"} onClose={onClose}>
      <form method="post" onSubmit={handleSubmit} noValidate className="grid gap-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField
          label="Client name"
          required
          maxLength={150}
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <TextAreaField
          label="Contact details (optional)"
          maxLength={2000}
          value={contact}
          onChange={(event) => setContact(event.target.value)}
          error={errors.contact_details}
        />
        {client && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-green"
              checked={isActive}
              onChange={(event) => {
                setIsActive(event.target.checked);
                setConfirming(false);
              }}
            />
            Active client
          </label>
        )}
        {confirming && (
          <Alert tone="error">
            An inactive client cannot receive new tasks. Existing tasks and billing records are
            kept. Save again to confirm.
          </Alert>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant={confirming ? "danger" : "primary"} disabled={saving}>
            {saving
              ? "Saving…"
              : confirming
                ? "Confirm deactivation"
                : client
                  ? "Save changes"
                  : "Add client"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
