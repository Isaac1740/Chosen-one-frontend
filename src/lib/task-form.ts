import type { Task, TaskCreate, TaskStatus, TaskUpdate } from "@/lib/api";
import { currentDate } from "@/lib/format";

export const TITLE_MAX = 200;
export const NOTES_MAX = 5000;

export interface TaskValues {
  title: string;
  client_id: string;
  assigned_to: string;
  due_date: string;
  notes: string;
  /** Used on create only; status changes go through their own endpoint. */
  status: TaskStatus;
}

export type TaskErrors = Partial<Record<keyof TaskValues, string>>;

export function initialValues(task?: Task): TaskValues {
  return {
    title: task?.title ?? "",
    client_id: task?.client_id ?? "",
    assigned_to: task?.assigned_to ?? "",
    due_date: task?.due_date ?? "",
    notes: task?.notes ?? "",
    status: task?.status ?? "script_writing",
  };
}

/** Usability checks only (NFR-030); the backend validates again and is authoritative. */
export function validateTask(values: TaskValues, savedDueDate?: string): TaskErrors {
  const errors: TaskErrors = {};
  const title = [...values.title.trim()].length;
  if (title === 0) errors.title = "Enter a title.";
  else if (title > TITLE_MAX) errors.title = `Use at most ${TITLE_MAX} characters.`;
  if (!values.client_id) errors.client_id = "Choose a client.";
  if (!values.assigned_to) errors.assigned_to = "Choose an employee.";
  if (!values.due_date) errors.due_date = "Choose a due date.";
  // An overdue task keeps its date while other fields are edited.
  else if (values.due_date !== savedDueDate && values.due_date < currentDate()) {
    errors.due_date = "Choose today or a later date.";
  }
  if ([...values.notes.trim()].length > NOTES_MAX) {
    errors.notes = `Use at most ${NOTES_MAX} characters.`;
  }
  return errors;
}

export function toCreate(values: TaskValues): TaskCreate {
  return { ...values, title: values.title.trim(), notes: values.notes.trim() || null };
}

/**
 * Only the fields that changed. An unchanged client or assignee is left out, so a task whose
 * client or assignee has since been deactivated can still be edited.
 */
export function toUpdate(task: Task, values: TaskValues): TaskUpdate {
  const update: TaskUpdate = {};
  const title = values.title.trim();
  const notes = values.notes.trim() || null;
  if (title !== task.title) update.title = title;
  if (values.client_id !== task.client_id) update.client_id = values.client_id;
  if (values.assigned_to !== task.assigned_to) update.assigned_to = values.assigned_to;
  if (values.due_date !== task.due_date) update.due_date = values.due_date;
  if (notes !== task.notes) update.notes = notes;
  return update;
}
