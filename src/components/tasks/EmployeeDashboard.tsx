"use client";

import { useCallback, useState } from "react";
import { DateFilter } from "@/components/tasks/DateFilter";
import { TaskTable } from "@/components/tasks/TaskTable";
import { Button } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataPanel } from "@/components/ui/Panel";
import { useToast } from "@/components/ui/Toast";
import { dashboard, tasks, type Task, type TaskStatus } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { formatDate, NEXT_STATUS, STATUS_LABELS } from "@/lib/format";
import { useResource } from "@/lib/useResource";

/**
 * Own tasks only (the backend scopes them). The single action moves a task one stage forward:
 * there is deliberately no create, edit, delete or submit control here (AC-037).
 */
export function EmployeeDashboard() {
  const [date, setDate] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const toast = useToast();
  const load = useCallback(() => dashboard.myTasks(date || undefined), [date]);
  const list = useResource(load);

  async function advance(task: Task, next: TaskStatus) {
    setBusyId(task.id);
    try {
      const updated = await tasks.changeStatus(task.id, next);
      toast.success(`“${task.title}” is now ${STATUS_LABELS[updated.status]}.`);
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
          date ? `Tasks due on ${formatDate(date)}.` : "Due today, plus unfinished overdue tasks."
        }
      />
      <div className="mb-4 max-w-xs">
        <DateFilter value={date} onChange={setDate} />
      </div>
      <DataPanel
        resource={list}
        isEmpty={(rows) => rows.length === 0}
        empty={{
          title: date ? "Nothing due on this date" : "Nothing due today",
          message: date ? "Clear the date to see today's work." : "You have no overdue tasks.",
        }}
      >
        {(rows) => (
          <TaskTable
            label="Your tasks"
            tasks={rows}
            actions={(task) => {
              const next = NEXT_STATUS[task.status];
              if (!next) return <span className="text-muted">—</span>;
              return (
                <Button
                  variant="secondary"
                  disabled={busyId === task.id}
                  // The second click of a double-click must not advance a second stage.
                  onClick={(event) => event.detail <= 1 && advance(task, next)}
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
      {toast.node}
    </>
  );
}
