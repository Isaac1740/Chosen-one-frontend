import { useId, type ComponentProps } from "react";
import { Input } from "@/components/ui/Input";

export interface FormFieldProps extends ComponentProps<"input"> {
  label: string;
  help?: string;
  error?: string;
}

/** Label + input + help/error text, wired together for screen readers (UI-030). */
export function FormField({ label, help, error, id, ...props }: FormFieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const describedBy =
    [help && `${inputId}-help`, error && `${inputId}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-xs font-semibold text-body">
        {label}
      </label>
      <Input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {help && (
        <p id={`${inputId}-help`} className="mt-1.5 text-xs text-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-xs font-medium text-red">
          {error}
        </p>
      )}
    </div>
  );
}
