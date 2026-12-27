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

/** Today in the business timezone, as YYYY-MM-DD. */
export function currentDate(now = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

export function formatTime(timestamp: string): string {
  return timeFormat.format(new Date(timestamp));
}

/** "Today", "Yesterday" or the date, for separating chat messages by day. */
export function formatDay(timestamp: string, now = new Date()): string {
  const day = currentDate(new Date(timestamp));
  if (day === currentDate(now)) return "Today";
  if (day === currentDate(new Date(now.getTime() - 24 * 60 * 60 * 1000))) return "Yesterday";
  return formatDate(day);
}

/** The current month in the business timezone, as YYYY-MM. */
export function currentMonth(now = new Date()): string {
  return currentDate(now).slice(0, 7);
}

/** "2026-12" plus -1 -> "2026-11". */
export function addMonths(month: string, delta: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + delta, 1)).toISOString().slice(0, 7);
}

const monthFormat = new Intl.DateTimeFormat(LOCALE, {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMonth(month: string): string {
  return monthFormat.format(new Date(`${month}-01T00:00:00Z`));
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
