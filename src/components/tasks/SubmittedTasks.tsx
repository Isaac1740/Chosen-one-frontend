"use client";

import { useCallback, useState } from "react";
import { TaskTable } from "@/components/tasks/TaskTable";
import { Button } from "@/components/ui/Button";
import { SelectField } from "@/components/ui/FormField";
import { PageHeading } from "@/components/ui/PageHeading";
import { Card, DataPanel } from "@/components/ui/Panel";
import { clients, submitted, users } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useResource } from "@/lib/useResource";

const PAGE_SIZE = 20;

async function loadFilterChoices() {
  const [clientList, userList] = await Promise.all([clients.list(), users.list()]);
  return {
    clients: clientList,
    employees: userList.filter((u) => u.role === "employee" && !u.pending),
  };
}

/** Both endpoints are admin only, so this is rendered only for admins. */
function AdminFilters({
  employeeId,
  clientId,
  onEmployee,
  onClient,
}: {
  employeeId: string;
  clientId: string;
  onEmployee: (id: string) => void;
  onClient: (id: string) => void;
}) {
  const choices = useResource(loadFilterChoices);
  return (
    <div className="mb-4">
      <Card>
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          <SelectField
            label="Employee"
            value={employeeId}
            onChange={(event) => onEmployee(event.target.value)}
          >
            <option value="">All employees</option>
            {choices.data?.employees.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Client"
            value={clientId}
            onChange={(event) => onClient(event.target.value)}
          >
            <option value="">All clients</option>
            {choices.data?.clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </SelectField>
        </div>
        {choices.error && (
          <p role="alert" className="px-4 pb-3 text-xs text-red">
            Could not load the filter lists: {choices.error.message}
          </p>
        )}
      </Card>
    </div>
  );
}

export function SubmittedTasks() {
  const { isAdmin } = useAuth();
  const [page, setPage] = useState(1);
  const [employeeId, setEmployeeId] = useState("");
  const [clientId, setClientId] = useState("");
  const load = useCallback(
    () =>
      submitted.list({ page, page_size: PAGE_SIZE, employee_id: employeeId, client_id: clientId }),
    [page, employeeId, clientId],
  );
  const list = useResource(load);
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeading
        title="Submitted"
        subtitle={isAdmin ? "Work handed over by the team." : "Your handed-over work."}
      />
      {isAdmin && (
        <AdminFilters
          employeeId={employeeId}
          clientId={clientId}
          onEmployee={(id) => {
            setEmployeeId(id);
            setPage(1);
          }}
          onClient={(id) => {
            setClientId(id);
            setPage(1);
          }}
        />
      )}
      <DataPanel
        resource={list}
        isEmpty={(result) => result.items.length === 0}
        empty={{ title: "No submitted tasks" }}
      >
        {(result) => (
          <TaskTable
            label="Submitted tasks"
            tasks={result.items}
            showAssignee={isAdmin}
            showSubmittedAt
            href={isAdmin ? (task) => `/tasks/${task.id}` : undefined}
          />
        )}
      </DataPanel>
      {(pages > 1 || page > 1) && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => setPage(page - 1)}
            disabled={page <= 1 || list.loading}
          >
            Previous
          </Button>
          <p role="status" className="text-sm text-muted">
            Page {page} of {pages} · {total} tasks
          </p>
          <Button
            variant="secondary"
            onClick={() => setPage(page + 1)}
            disabled={page >= pages || list.loading}
          >
            Next
          </Button>
        </nav>
      )}
    </>
  );
}
