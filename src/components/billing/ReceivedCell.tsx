"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { billing, type BillingRecord } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { amountError, formatINR } from "@/lib/money";

/** Click the amount to edit it in place (UI-024). Enter saves, Escape cancels. */
export function ReceivedCell({
  record,
  clientName,
  onSaved,
}: {
  record: BillingRecord;
  clientName: string;
  onSaved: (saved: BillingRecord) => void;
}) {
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Set when editing ends, so focus goes back to the amount button when it reappears.
  const [refocus, setRefocus] = useState(false);

  function stop() {
    setValue(null);
    setError(null);
    setSaving(false);
    setRefocus(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (value === null) return;
    const invalid = amountError(value, { positive: false });
    if (invalid) return setError(invalid);
    setSaving(true);
    try {
      // Pending and status come back computed by the server.
      onSaved(await billing.update(record.id, { received_amount: value.trim() }));
      stop();
    } catch (cause) {
      const failure = toApiError(cause);
      setError(failure.details[0]?.message ?? failure.message);
      setSaving(false);
    }
  }

  if (value === null) {
    return (
      <button
        type="button"
        ref={(button) => {
          if (button && refocus) {
            button.focus();
            setRefocus(false);
          }
        }}
        onClick={() => setValue(record.received_amount)}
        className="rounded-control border border-dashed border-field px-2 py-1 whitespace-nowrap hover:bg-hover"
      >
        <span className="sr-only">Edit amount received from {clientName}: </span>
        {formatINR(record.received_amount)} <span aria-hidden="true">✎</span>
      </button>
    );
  }

  return (
    <form method="post" onSubmit={save} noValidate className="grid justify-items-end gap-1.5">
      <Input
        autoFocus
        inputMode="decimal"
        aria-label={`Amount received from ${clientName}`}
        aria-invalid={error ? true : undefined}
        value={value}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && stop()}
        className="w-36"
      />
      <div className="flex gap-1.5">
        <Button type="submit" disabled={saving}>
          Save
        </Button>
        <Button variant="secondary" onClick={stop}>
          Cancel
        </Button>
      </div>
      {error && (
        <p role="alert" className="max-w-52 text-xs text-red">
          {error}
        </p>
      )}
    </form>
  );
}
