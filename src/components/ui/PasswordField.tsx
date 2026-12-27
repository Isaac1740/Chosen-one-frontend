"use client";

import { useState, type ComponentProps } from "react";
import { Field, type FieldProps } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";

/** A password input with a button that reveals what has been typed. */
export function PasswordField({
  label,
  help,
  error,
  id,
  ...props
}: Omit<ComponentProps<"input">, "type"> & FieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} help={help} error={error} id={id}>
      {(control) => (
        <div className="relative">
          <Input
            {...control}
            {...props}
            type={visible ? "text" : "password"}
            // A revealed password must not be autocorrected or sent to a spellchecker.
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="pr-16"
          />
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
            aria-controls={control.id}
            className="absolute inset-y-0 right-0 rounded-control px-3 text-xs font-semibold text-green"
          >
            {visible ? "Hide" : "Show"}
          </button>
        </div>
      )}
    </Field>
  );
}
