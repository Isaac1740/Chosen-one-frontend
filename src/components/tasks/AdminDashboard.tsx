"use client";

import { useCallback, useEffect, useState } from "react";
import { DateFilter } from "@/components/tasks/DateFilter";
import { DeleteTaskDialog } from "@/components/tasks/DeleteTaskDialog";
import { NotificationPrompt } from "@/components/tasks/NotificationPrompt";
import { StatusFilter } from "@/components/tasks/StatusFilter";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";
import { TaskTable } from "@/components/tasks/TaskTable";
import { Button } from "@/components/ui/Button";
import { FormField, SelectField } from "@/components/ui/FormField";
import { PageHeading } from "@/components/ui/PageHeading";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Card, DataPanel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { clients, dashboard, tasks, users, type OpenStatus, type Task } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { useResource } from "@/lib/useResource";

const SEARCH_DELAY_MS = 600;

async function loadFilterChoices() {
  const [clientList, userList] = await Promise.all([clients.list(), users.list()]);
  return {
    clients: clientList,
    employees: userList.filter((u) => u.role === "employee" && !u.pending),
  };
}

export function AdminDashboard() {
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<OpenStatus | "">("");
  const [employeeId, setEmployeeId] = useState("");
  const [clientId, setClientId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [editing, setEditing] = useState<Task | "new" | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [submitting, setSubmitting] = useState<Task | null>(null);
  const toast = useToast();

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText]);

  const load = useCallback(
    () =>
      dashboard.adminTasks({
        date,
        // The backend ignores the status filter in the deleted view; do not send it.
        status: deleted ? undefined : status || undefined,
        employee_id: employeeId,
        client_id: clientId,
        search,
        deleted,
      }),
    [date, status, employeeId, clientId, search, deleted],
  );
  const list = useResource(load);
  const choices = useResource(loadFilterChoices);

  async function restore(task: Task) {
    try {
      await tasks.restore(task.id);
      toast.success(`Restored “${task.title}”.`);
    } catch (cause) {
      toast.failure(toApiError(cause).message);
    }
    list.reload();
  }

  function saved(task: Task) {
    if (editing !== "new") toast.success("Task saved.");
    else if (task.status === "submitted") {
      toast.success("Task created as submitted. It is on the Submitted page.");
    } else toast.success("Task created.");
    list.reload();
  }

  const filtered = !!(date || status || employeeId || clientId || search);

  return (
    <>
      <PageHeading
        eyebrow="Production overview"
        title="Dashboard"
        actions={<Button onClick={() => setEditing("new")}>+ New task</Button>}
      />

      <NotificationPrompt about="an employee marks a task done" />

      <div className="mb-4">
        <Card>
          <div className="grid gap-3 p-4 sm:grid-cols-2 wide:grid-cols-3">
            <FormField
              label="Search"
              type="search"
              placeholder="Client, title, assignee or notes"
              maxLength={200}
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <DateFilter value={date} onChange={setDate} />
            <StatusFilter value={status} onChange={setStatus} disabled={deleted} />
            <SelectField
              label="Employee"
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
            >
              <option value="">All employees</option>
              {choices.data?.employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                  {!employee.is_active && " (deactivated)"}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Client"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
            >
              <option value="">All clients</option>
              {choices.data?.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                  {!client.is_active && " (inactive)"}
                </option>
              ))}
            </SelectField>
            <label className="flex min-h-10.5 items-center gap-2 self-end text-sm">
              <input
                type="checkbox"
                className="size-4 accent-green"
                checked={deleted}
                onChange={(event) => setDeleted(event.target.checked)}
              />
              Show deleted
            </label>
          </div>
          {choices.error && (
            <p role="alert" className="px-4 pb-3 text-xs text-red">
              Could not load the filter lists: {choices.error.message}
            </p>
          )}
        </Card>
      </div>

      <DataPanel
        resource={list}
        isEmpty={(rows) => rows.length === 0}
        empty={{
          title: deleted ? "No deleted tasks" : filtered ? "No matching tasks" : "No tasks yet",
          message: filtered
            ? "Try changing or clearing the filters."
            : deleted
              ? undefined
              : "Create a task to get the production moving.",
        }}
      >
        {(rows) => (
          <TaskTable
            label={deleted ? "Deleted tasks" : "Tasks"}
            tasks={rows}
            showAssignee
            href={(task) => `/tasks/${task.id}`}
            actions={(task) =>
              deleted ? (
                <Button variant="secondary" onClick={() => restore(task)}>
                  Restore<span className="sr-only">: {task.title}</span>
                </Button>
              ) : (
                <>
                  {task.status === "done" && (
                    <Button onClick={() => setSubmitting(task)}>
                      Submit<span className="sr-only">: {task.title}</span>
                    </Button>
                  )}
                  <Button variant="secondary" onClick={() => setEditing(task)}>
                    Edit<span className="sr-only">: {task.title}</span>
                  </Button>
                  <Button variant="ghost" className="text-red" onClick={() => setDeleting(task)}>
                    Delete<span className="sr-only">: {task.title}</span>
                  </Button>
                </>
              )
            }
          />
        )}
      </DataPanel>

      {editing && (
        <TaskFormModal
          task={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}
      {deleting && (
        <DeleteTaskDialog
          task={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            toast.success("Task deleted.");
            list.reload();
          }}
        />
      )}
      {submitting && (
        <ConfirmDialog
          title="Submit task?"
          confirmLabel="Submit task"
          tone="primary"
          onConfirm={async () => {
            await tasks.changeStatus(submitting.id, "submitted");
            toast.success(`“${submitting.title}” is now on the Submitted page.`);
            list.reload();
          }}
          onClose={() => setSubmitting(null)}
        >
          “{submitting.title}” will move from the dashboard to the Submitted page.
        </ConfirmDialog>
      )}
      {toast.node}
    </>
  );
}
