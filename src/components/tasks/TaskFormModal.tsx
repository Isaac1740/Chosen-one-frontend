"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField, SelectField, TextAreaField } from "@/components/ui/FormField";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Modal } from "@/components/ui/Modal";
import { clients, tasks, users, type Task, type TaskStatus } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { currentDate, STATUS_LABELS, STATUSES } from "@/lib/format";
import {
  initialValues,
  NOTES_MAX,
  TITLE_MAX,
  toCreate,
  toUpdate,
  validateTask,
  type TaskErrors,
  type TaskValues,
} from "@/lib/task-form";
import { useResource } from "@/lib/useResource";

export interface TaskFormModalProps {
  /** Present when editing. */
  task?: Task;
  onClose: () => void;
  onSaved: (saved: Task) => void;
}

interface Option {
  id: string;
  name: string;
}

/** The current value of an edited task stays selectable even if no longer offered to others. */
function withCurrent(options: Option[], id: string | undefined, name: string, note: string) {
  if (!id || options.some((option) => option.id === id)) return options;
  return [...options, { id, name: `${name} (${note})` }];
}

/** Create and edit, including reassignment. Admin only. */
export function TaskFormModal({ task, onClose, onSaved }: TaskFormModalProps) {
  const [values, setValues] = useState<TaskValues>(() => initialValues(task));
  const [errors, setErrors] = useState<TaskErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Fetched each time the form opens, so the choices are current.
  const loadChoices = useCallback(async () => {
    const [clientList, userList] = await Promise.all([clients.list(true), users.list()]);
    return {
      clients: clientList as Option[],
      employees: userList.filter((u) => u.role === "employee" && u.is_active && !u.pending),
    };
  }, []);
  const choices = useResource(loadChoices);

  const set = <K extends keyof TaskValues>(key: K, value: TaskValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const invalid = validateTask(values, task?.due_date);
    setErrors(invalid);
    setFormError(null);
    if (Object.keys(invalid).length > 0) return;

    setSaving(true);
    try {
      let saved: Task;
      if (!task) saved = await tasks.create(toCreate(values));
      else {
        const update = toUpdate(task, values);
        saved = Object.keys(update).length ? await tasks.update(task.id, update) : task;
      }
      onSaved(saved);
      onClose();
    } catch (cause) {
      const failure = toApiError(cause);
      const fields: TaskErrors = {};
      for (const detail of failure.details) {
        if (detail.field in values) fields[detail.field as keyof TaskValues] = detail.message;
      }
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(failure.message);
      setSaving(false);
    }
  }

  function body() {
    if (choices.error) {
      return <ErrorState message={choices.error.message} onRetry={choices.reload} />;
    }
    if (!choices.data) return <LoadingState />;

    const clientOptions = withCurrent(
      choices.data.clients,
      task?.client_id,
      task?.client_name ?? "",
      "inactive",
    );
    const employeeOptions = withCurrent(
      choices.data.employees,
      task?.assigned_to,
      task?.assignee_name ?? "",
      "deactivated",
    );

    return (
      <form method="post" onSubmit={handleSubmit} noValidate className="grid gap-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField
          label="Title"
          required
          maxLength={TITLE_MAX}
          value={values.title}
          onChange={(event) => set("title", event.target.value)}
          error={errors.title}
        />
        <SelectField
          label="Client"
          required
          value={values.client_id}
          onChange={(event) => set("client_id", event.target.value)}
          error={errors.client_id}
          help={clientOptions.length ? undefined : "There are no active clients yet."}
        >
          <option value="">Select a client</option>
          {clientOptions.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Assigned to"
          required
          value={values.assigned_to}
          onChange={(event) => set("assigned_to", event.target.value)}
          error={errors.assigned_to}
          help={employeeOptions.length ? undefined : "There are no active employees yet."}
        >
          <option value="">Select an employee</option>
          {employeeOptions.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.name}
            </option>
          ))}
        </SelectField>
        <FormField
          label="Due date"
          type="date"
          required
          min={currentDate()}
          value={values.due_date}
          onChange={(event) => set("due_date", event.target.value)}
          error={errors.due_date}
        />
        {!task && (
          <SelectField
            label="Status"
            value={values.status}
            onChange={(event) => set("status", event.target.value as TaskStatus)}
            error={errors.status}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </SelectField>
        )}
        <TextAreaField
          label="Notes (optional)"
          maxLength={NOTES_MAX}
          value={values.notes}
          onChange={(event) => set("notes", event.target.value)}
          error={errors.notes}
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : task ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <Modal title={task ? "Edit task" : "Create a task"} onClose={onClose}>
      {body()}
    </Modal>
  );
}
