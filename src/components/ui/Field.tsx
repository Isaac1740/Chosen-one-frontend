import { useId, type ReactNode } from "react";

export interface FieldProps {
  label: string;
  help?: string;
  error?: string;
  id?: string;
}

export interface ControlProps {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
}

/** Label + control + help/error text, wired together for screen readers (UI-030). */
export function Field({
  label,
  help,
  error,
  id,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const generated = useId();
  const controlId = id ?? generated;
  const describedBy =
    [help && `${controlId}-help`, error && `${controlId}-error`].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div>
      <label htmlFor={controlId} className="mb-1.5 block text-xs font-semibold text-body">
        {label}
      </label>
      {children({
        id: controlId,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {help && (
        <p id={`${controlId}-help`} className="mt-1.5 text-xs text-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={`${controlId}-error`} role="alert" className="mt-1.5 text-xs font-medium text-red">
          {error}
        </p>
      )}
    </div>
  );
}
