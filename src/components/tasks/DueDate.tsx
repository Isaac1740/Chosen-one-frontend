import type { Task } from "@/lib/api";
import { formatDate } from "@/lib/format";

/** The backend decides what is overdue, using the business timezone (FR-322). */
export function DueDate({ task }: { task: Task }) {
  if (!task.overdue) return <span className="whitespace-nowrap">{formatDate(task.due_date)}</span>;
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-1.5 font-semibold text-red">
      <span className="whitespace-nowrap">{formatDate(task.due_date)}</span>
      <span className="rounded-full bg-red-pale px-2 py-0.5 text-eyebrow font-bold uppercase">
        Overdue
      </span>
    </span>
  );
}
