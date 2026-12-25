import { cx } from "@/lib/cx";

/** Task statuses (FR-300) and payment statuses (FR-276). The label carries the meaning; colour
 *  only reinforces it (UI-030). */
const PILLS = {
  script_writing: ["Script writing", "bg-violet-pale text-violet"],
  shooting: ["Shooting", "bg-blue-pale text-blue"],
  editing: ["Editing", "bg-orange-pale text-orange"],
  done: ["Done", "bg-teal-pale text-teal"],
  submitted: ["Submitted", "bg-green-pale text-green-dark"],
  paid: ["Paid", "bg-green-pale text-green-dark"],
  partially_paid: ["Partially paid", "bg-orange-pale text-orange"],
  unpaid: ["Unpaid", "bg-neutral-pale text-neutral"],
} as const;

export type PillStatus = keyof typeof PILLS;

export function StatusPill({ status }: { status: PillStatus }) {
  const [label, colors] = PILLS[status];
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold whitespace-nowrap",
        colors,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
