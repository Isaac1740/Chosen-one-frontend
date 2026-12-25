import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";

/** One exact date, no ranges (FR-320). An empty value means no date filter. */
export function DateFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (date: string) => void;
}) {
  return (
    <div className="flex items-end gap-2">
      <FormField
        label="Due date"
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button variant="secondary" onClick={() => onChange("")} disabled={!value}>
        Clear<span className="sr-only"> date</span>
      </Button>
    </div>
  );
}
