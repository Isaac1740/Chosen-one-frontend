"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField, TextAreaField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { billing, type BillingRecord, type BillingRow } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { formatMonth } from "@/lib/format";
import { amountError } from "@/lib/money";

type Field = "expected_amount" | "received_amount" | "notes";

/** Create (row without a record) or edit. Client and month are fixed (they are immutable). */
export function RecordModal({
  row,
  month,
  onClose,
  onSaved,
  onConflict,
}: {
  row: BillingRow;
  /** YYYY-MM */
  month: string;
  onClose: () => void;
  onSaved: (saved: BillingRecord) => void;
  /** Someone else created the record meanwhile. */
  onConflict: () => void;
}) {
  const record = row.billing;
  const [values, setValues] = useState({
    expected_amount: record?.expected_amount ?? "",
    received_amount: record?.received_amount ?? "0",
    notes: record?.notes ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: Field, value: string) => setValues((v) => ({ ...v, [key]: value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const invalid = {
      expected_amount: amountError(values.expected_amount, { positive: true }),
      received_amount: amountError(values.received_amount, { positive: false }),
      notes: [...values.notes.trim()].length > 5000 ? "Use at most 5000 characters." : undefined,
    };
    setErrors(invalid);
    setFormError(null);
    if (Object.values(invalid).some(Boolean)) return;

    setSaving(true);
    const body = {
      expected_amount: values.expected_amount.trim(),
      received_amount: values.received_amount.trim(),
      notes: values.notes.trim() || null,
    };
    try {
      onSaved(
        record
          ? await billing.update(record.id, body)
          : await billing.create({
              ...body,
              client_id: row.client_id,
              billing_month: `${month}-01`,
            }),
      );
      onClose();
    } catch (cause) {
      const failure = toApiError(cause);
      const fields: Partial<Record<Field, string>> = {};
      for (const detail of failure.details) {
        if (detail.field in values) fields[detail.field as Field] = detail.message;
      }
      setErrors(fields);
      if (Object.keys(fields).length === 0) {
        // Field errors for values that are not inputs here (such as the month) are shown too.
        setFormError(failure.details[0]?.message ?? failure.message);
      }
      if (failure.code === "billing_duplicate") onConflict();
      setSaving(false);
    }
  }

  return (
    <Modal title={record ? "Edit billing record" : "Add billing record"} onClose={onClose}>
      <form method="post" onSubmit={handleSubmit} noValidate className="grid gap-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <dl className="grid grid-cols-2 gap-3 rounded-control bg-canvas p-3 text-sm">
          <div className="min-w-0">
            <dt className="text-xs text-muted">Client</dt>
            <dd className="font-semibold break-words">{row.client_name}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Month</dt>
            <dd className="font-semibold">{formatMonth(month)}</dd>
          </div>
        </dl>
        <FormField
          label="Expected amount (₹)"
          inputMode="decimal"
          required
          autoComplete="off"
          value={values.expected_amount}
          onChange={(event) => set("expected_amount", event.target.value)}
          error={errors.expected_amount}
        />
        <FormField
          label="Received amount (₹)"
          inputMode="decimal"
          required
          autoComplete="off"
          value={values.received_amount}
          onChange={(event) => set("received_amount", event.target.value)}
          error={errors.received_amount}
        />
        <TextAreaField
          label="Notes (optional)"
          maxLength={5000}
          value={values.notes}
          onChange={(event) => set("notes", event.target.value)}
          error={errors.notes}
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : record ? "Save changes" : "Add record"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
