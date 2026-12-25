"use client";

import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { DeleteTaskDialog } from "@/components/tasks/DeleteTaskDialog";
import { DueDate } from "@/components/tasks/DueDate";
import { HistoryTimeline } from "@/components/tasks/HistoryTimeline";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { SelectField } from "@/components/ui/FormField";
import { LoadingState } from "@/components/ui/LoadingState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Card } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";
import { useToast } from "@/components/ui/Toast";
import { tasks, type HistoryEvent, type Task, type TaskStatus } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { formatDateTime, STATUS_LABELS, STATUSES } from "@/lib/format";
import { useResource } from "@/lib/useResource";

/** Every page of history, returned oldest first. */
async function loadHistory(id: string): Promise<HistoryEvent[]> {
  const events: HistoryEvent[] = [];
  for (let page = 1; ; page += 1) {
    const result = await tasks.getHistory(id, page);
    events.push(...result.items);
    if (result.items.length === 0 || events.length >= result.total) return events.reverse();
  }
}

function Item({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-eyebrow font-bold text-muted uppercase">{term}</dt>
      <dd className="mt-1 break-words">{children}</dd>
    </div>
  );
}

/** Admin only: status is set freely here, including submit and reopen (FR-303). */
function StatusControl({ task, onChange }: { task: Task; onChange: (s: TaskStatus) => void }) {
  const [choice, setChoice] = useState<TaskStatus>(task.status);
  return (
    <div className="flex items-end gap-2">
      <SelectField
        label="Change status"
        value={choice}
        onChange={(event) => setChoice(event.target.value as TaskStatus)}
      >
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </SelectField>
      <Button onClick={() => onChange(choice)} disabled={choice === task.status}>
        Update status
      </Button>
    </div>
  );
}

export function TaskDetail({ id }: { id: string }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();
  const load = useCallback(async () => {
    const [task, events] = await Promise.all([tasks.get(id), loadHistory(id)]);
    return { task, events };
  }, [id]);
  const detail = useResource(load);

  async function run(action: () => Promise<unknown>, message: string) {
    try {
      await action();
      toast.success(message);
    } catch (cause) {
      toast.failure(toApiError(cause).message);
    }
    detail.reload();
  }

  const back = (
    <Link href="/dashboard" className="font-semibold text-green underline">
      ← Back to the dashboard
    </Link>
  );

  if (detail.error) {
    // 422 is what a malformed id gets.
    if (detail.error.status === 404 || detail.error.status === 422) {
      return <EmptyState icon="?" title="Task not found" action={back} />;
    }
    return <ErrorState message={detail.error.message} onRetry={detail.reload} />;
  }
  if (detail.loading || !detail.data) return <LoadingState />;

  const { task, events } = detail.data;

  return (
    <>
      <p className="mb-4 text-sm">{back}</p>
      <PageHeading
        eyebrow={task.client_name}
        title={task.title}
        actions={
          <div className="flex flex-wrap gap-2">
            {task.deleted_at ? (
              <Button onClick={() => run(() => tasks.restore(task.id), "Task restored.")}>
                Restore
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  Edit
                </Button>
                <Button variant="danger" onClick={() => setDeleting(true)}>
                  Delete
                </Button>
              </>
            )}
          </div>
        }
      />

      {task.deleted_at && (
        <div className="mb-4">
          <Alert tone="error">This task is deleted. Restore it to make changes.</Alert>
        </div>
      )}

      <div className="grid items-start gap-4 wide:grid-cols-[3fr_2fr]">
        <Card>
          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <Item term="Client">{task.client_name}</Item>
            <Item term="Assigned to">{task.assignee_name}</Item>
            <Item term="Due date">
              <DueDate task={task} />
            </Item>
            <Item term="Status">
              <StatusPill status={task.status} />
            </Item>
            <div className="min-w-0 sm:col-span-2">
              <dt className="text-eyebrow font-bold text-muted uppercase">Notes</dt>
              <dd className="mt-1 break-words whitespace-pre-wrap">{task.notes ?? "—"}</dd>
            </div>
            <Item term="Created">{formatDateTime(task.created_at)}</Item>
            <Item term="Updated">{formatDateTime(task.updated_at)}</Item>
            <Item term="Completed">{formatDateTime(task.completed_at)}</Item>
            <Item term="Submitted">{formatDateTime(task.submitted_at)}</Item>
            {task.deleted_at && <Item term="Deleted">{formatDateTime(task.deleted_at)}</Item>}
          </dl>
          {!task.deleted_at && (
            <div className="border-t border-line p-5">
              {/* Keyed so the selection follows the saved status. */}
              <StatusControl
                key={task.status}
                task={task}
                onChange={(status) =>
                  run(
                    () => tasks.changeStatus(task.id, status),
                    `Status set to ${STATUS_LABELS[status]}.`,
                  )
                }
              />
            </div>
          )}
        </Card>

        <Card>
          <div className="p-5">
            <h2 className="mb-4 text-base font-bold">History</h2>
            <HistoryTimeline events={events} />
          </div>
        </Card>
      </div>

      {editing && (
        <TaskFormModal
          task={task}
          onClose={() => setEditing(false)}
          onSaved={() => {
            toast.success("Task saved.");
            detail.reload();
          }}
        />
      )}
      {deleting && (
        <DeleteTaskDialog
          task={task}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            toast.success("Task deleted.");
            detail.reload();
          }}
        />
      )}
      {toast.node}
    </>
  );
}
