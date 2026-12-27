import Link from "next/link";
import type { ReactNode } from "react";
import { DueDate } from "@/components/tasks/DueDate";
import { StatusPill } from "@/components/ui/StatusPill";
import { Cell, Row, Table } from "@/components/ui/Table";
import type { Task } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

export interface TaskTableProps {
  label: string;
  tasks: Task[];
  showAssignee?: boolean;
  /** Adds the submitted_at column in place of the status. */
  showSubmittedAt?: boolean;
  /** Where a title leads; without it the title is plain text (employees have no detail page). */
  href?: (task: Task) => string;
  actions?: (task: Task) => ReactNode;
}

export function TaskTable({
  label,
  tasks,
  showAssignee,
  showSubmittedAt,
  href,
  actions,
}: TaskTableProps) {
  const columns = [
    "Client",
    "Task",
    ...(showAssignee ? ["Assigned to"] : []),
    "Due date",
    showSubmittedAt ? "Submitted" : "Status",
    ...(actions ? ["Actions"] : []),
  ];

  return (
    <Table label={label} columns={columns}>
      {tasks.map((task) => (
        <Row key={task.id}>
          <Cell label="Client">{task.client_name}</Cell>
          <Cell label="Task" className="font-semibold text-ink">
            {href ? (
              <Link href={href(task)} className="text-green underline underline-offset-2">
                {task.title}
              </Link>
            ) : (
              task.title
            )}
          </Cell>
          {showAssignee && <Cell label="Assigned to">{task.assignee_name}</Cell>}
          <Cell label="Due date">
            <DueDate task={task} />
          </Cell>
          {showSubmittedAt ? (
            <Cell label="Submitted">{formatDateTime(task.submitted_at)}</Cell>
          ) : (
            <Cell label="Status">
              <StatusPill status={task.status} />
            </Cell>
          )}
          {actions && (
            <Cell label="Actions">
              <div className="flex flex-wrap justify-end gap-2 nav:justify-start">
                {actions(task)}
              </div>
            </Cell>
          )}
        </Row>
      ))}
    </Table>
  );
}
