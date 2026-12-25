import type { TaskStatus } from "@/lib/api";

const LOCALE = "en-IN"; // UI-032
// Matches the backend's BUSINESS_TIMEZONE default (FR-322), so every user sees the same clock.
const TIME_ZONE = "Asia/Kolkata";

// A due date is a calendar date (FR-321): format it in UTC so it can never shift a day.
const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

/** "2026-12-05" -> "05 Dec 2026". */
export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatDateTime(timestamp: string | null): string {
  return timestamp ? dateTimeFormat.format(new Date(timestamp)) : "—";
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  script_writing: "Script writing",
  shooting: "Shooting",
  editing: "Editing",
  done: "Done",
  submitted: "Submitted",
};

export const STATUSES = Object.keys(STATUS_LABELS) as TaskStatus[];

/** The employee's forward path (FR-302). Nothing follows `done`: employees cannot submit. */
export const NEXT_STATUS: Partial<Record<TaskStatus, TaskStatus>> = {
  script_writing: "shooting",
  shooting: "editing",
  editing: "done",
};
