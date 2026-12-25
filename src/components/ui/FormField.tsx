import type { ComponentProps } from "react";
import { Field, type FieldProps } from "@/components/ui/Field";
import { Input, Select, TextArea } from "@/components/ui/Input";

export function FormField({
  label,
  help,
  error,
  id,
  ...props
}: ComponentProps<"input"> & FieldProps) {
  return (
    <Field label={label} help={help} error={error} id={id}>
      {(control) => <Input {...control} {...props} />}
    </Field>
  );
}

export function SelectField({
  label,
  help,
  error,
  id,
  ...props
}: ComponentProps<"select"> & FieldProps) {
  return (
    <Field label={label} help={help} error={error} id={id}>
      {(control) => <Select {...control} {...props} />}
    </Field>
  );
}

export function TextAreaField({
  label,
  help,
  error,
  id,
  ...props
}: ComponentProps<"textarea"> & FieldProps) {
  return (
    <Field label={label} help={help} error={error} id={id}>
      {(control) => <TextArea {...control} {...props} />}
    </Field>
  );
}
