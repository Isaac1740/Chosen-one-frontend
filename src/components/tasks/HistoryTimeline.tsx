import type { HistoryEvent, TaskStatus } from "@/lib/api";
import { formatDateTime, STATUS_LABELS } from "@/lib/format";

const EVENT_LABELS: Record<string, string> = {
  created: "Created",
  status_changed: "Status changed",
  submitted: "Submitted",
  reassigned: "Reassigned",
  edited: "Edited",
  deleted: "Deleted",
  restored: "Restored",
};

const label = (status: string) => STATUS_LABELS[status as TaskStatus] ?? status;

/** Expects events oldest first. */
export function HistoryTimeline({ events }: { events: HistoryEvent[] }) {
  return (
    <ol className="ml-1.5 border-l-2 border-line">
      {events.map((event) => (
        <li key={event.id} className="relative pb-5 pl-5 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-paper bg-green"
          />
          <p className="font-semibold">{EVENT_LABELS[event.event_type] ?? event.event_type}</p>
          {event.new_status && (
            <p className="text-sm text-body">
              {event.old_status && `${label(event.old_status)} → `}
              {label(event.new_status)}
            </p>
          )}
          {event.notes && <p className="text-sm break-words text-body">{event.notes}</p>}
          <p className="text-xs text-muted">
            {event.changed_by_name} · {formatDateTime(event.changed_at)}
          </p>
        </li>
      ))}
    </ol>
  );
}
