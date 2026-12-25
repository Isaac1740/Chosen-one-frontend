import { SelectField } from "@/components/ui/FormField";
import type { OpenStatus } from "@/lib/api";
import { STATUS_LABELS, STATUSES } from "@/lib/format";

// `submitted` is never an option: those tasks live on the Submitted page (FR-225).
const OPTIONS = STATUSES.filter((status): status is OpenStatus => status !== "submitted");

export function StatusFilter({
  value,
  onChange,
  disabled,
}: {
  value: OpenStatus | "";
  onChange: (status: OpenStatus | "") => void;
  disabled?: boolean;
}) {
  return (
    <SelectField
      label="Status"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as OpenStatus | "")}
    >
      <option value="">All statuses</option>
      {OPTIONS.map((status) => (
        <option key={status} value={status}>
          {STATUS_LABELS[status]}
        </option>
      ))}
    </SelectField>
  );
}
