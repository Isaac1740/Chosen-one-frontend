"use client";

import { useCallback, useState } from "react";
import { DateFilter } from "@/components/tasks/DateFilter";
import { NotificationPrompt } from "@/components/tasks/NotificationPrompt";
import { TaskTable } from "@/components/tasks/TaskTable";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataPanel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { dashboard, tasks, type Task, type TaskStatus } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { formatDate, NEXT_STATUS, STATUS_LABELS } from "@/lib/format";
import { useResource } from "@/lib/useResource";

/**
 * Own tasks only (the backend scopes them). A task moves one stage forward, with a confirmation
 * before "done", and a done task can be moved back to editing. There is deliberately no create,
 * edit, delete or submit control here (AC-037).
 */
export function EmployeeDashboard() {
  const [date, setDate] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [finishing, setFinishing] = useState<Task | null>(null);
  const toast = useToast();
  const load = useCallback(() => dashboard.myTasks(date || undefined), [date]);
  const list = useResource(load);

  async function change(task: Task, status: TaskStatus) {
    const updated = await tasks.changeStatus(task.id, status);
    toast.success(`“${task.title}” is now ${STATUS_LABELS[updated.status]}.`);
  }

  async function move(task: Task, status: TaskStatus) {
    setBusyId(task.id);
    try {
      await change(task, status);
    } catch (cause) {
      // Typically an admin moved or deleted it meanwhile; the reload shows the truth.
      toast.failure(toApiError(cause).message);
    }
    setBusyId(null);
    list.reload();
  }

  return (
    <>
      <PageHeading
        eyebrow="Your work"
        title="Dashboard"
        subtitle={
          date
            ? `Tasks due on ${formatDate(date)}.`
            : "All your tasks that are not submitted yet, earliest due first."
        }
      />
      <NotificationPrompt about="a task is assigned to you" />
      <div className="mb-4 max-w-xs">
        <DateFilter value={date} onChange={setDate} />
      </div>
      <DataPanel
        resource={list}
        isEmpty={(rows) => rows.length === 0}
        empty={{
          title: date ? "Nothing due on this date" : "No tasks",
          message: date
            ? "Clear the date to see all your tasks."
            : "You have nothing assigned right now.",
        }}
      >
        {(rows) => (
          <TaskTable
            label="Your tasks"
            tasks={rows}
            actions={(task) => {
              if (task.status === "done") {
                return (
                  <Button
                    variant="secondary"
                    disabled={busyId === task.id}
                    onClick={(event) => event.detail <= 1 && move(task, "editing")}
                  >
                    Move back to {STATUS_LABELS.editing}
                    <span className="sr-only">: {task.title}</span>
                  </Button>
                );
              }
              const next = NEXT_STATUS[task.status];
              if (!next) return <span className="text-muted">—</span>;
              return (
                <Button
                  variant="secondary"
                  disabled={busyId === task.id}
                  // The second click of a double-click must not advance a second stage.
                  onClick={(event) => {
                    if (event.detail > 1) return;
                    if (next === "done") setFinishing(task);
                    else void move(task, next);
                  }}
                >
                  <span>
                    Move to next stage
                    <span className="block text-xs font-normal text-muted">
                      → {STATUS_LABELS[next]}
                    </span>
                  </span>
                  <span className="sr-only">: {task.title}</span>
                </Button>
              );
            }}
          />
        )}
      </DataPanel>
      {finishing && (
        <ConfirmDialog
          title="Mark as done?"
          confirmLabel="Mark as done"
          tone="primary"
          onConfirm={async () => {
            await change(finishing, "done");
            list.reload();
          }}
          onClose={() => setFinishing(null)}
        >
          “{finishing.title}” will be marked as done. You can move it back to editing until it is
          submitted.
        </ConfirmDialog>
      )}
      {toast.node}
    </>
  );
}
