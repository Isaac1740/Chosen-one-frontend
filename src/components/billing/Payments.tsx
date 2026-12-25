"use client";

import { useCallback, useState } from "react";
import { ClientModal } from "@/components/billing/ClientModal";
import { ReceivedCell } from "@/components/billing/ReceivedCell";
import { RecordModal } from "@/components/billing/RecordModal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataPanel } from "@/components/ui/Panel";
import { StatusPill } from "@/components/ui/StatusPill";
import { Cell, Row, Table } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { billing, clients, type BillingRecord, type BillingRow, type Client } from "@/lib/api";
import { addMonths, currentMonth, formatMonth } from "@/lib/format";
import { formatINR } from "@/lib/money";
import { useResource } from "@/lib/useResource";

export function Payments() {
  const [thisMonth] = useState(() => currentMonth());
  const [month, setMonth] = useState(thisMonth);
  const [showInactive, setShowInactive] = useState(false);
  const [recordFor, setRecordFor] = useState<BillingRow | null>(null);
  const [clientForm, setClientForm] = useState<Client | "new" | null>(null);
  const toast = useToast();

  // The month view has no contact details, so the client list is loaded alongside it.
  const load = useCallback(async () => {
    const [rows, all] = await Promise.all([billing.month(`${month}-01`), clients.list()]);
    return { rows, clients: all };
  }, [month]);
  const view = useResource(load);

  // Past months and the current one; anything incomplete or later is ignored.
  function choose(next: string) {
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(next) && next <= thisMonth) setMonth(next);
  }

  function applyRecord(record: BillingRecord) {
    view.mutate((data) => ({
      ...data,
      rows: data.rows.map((row) =>
        row.client_id === record.client_id && record.billing_month === `${month}-01`
          ? { ...row, billing: record }
          : row,
      ),
    }));
  }

  const noClients = !view.loading && view.data?.clients.length === 0;

  return (
    <>
      <PageHeading
        eyebrow="Finance"
        title="Payment Details"
        actions={<Button onClick={() => setClientForm("new")}>+ Add client</Button>}
      />

      <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="flex items-end gap-2">
          <Button variant="secondary" onClick={() => choose(addMonths(month, -1))}>
            <span aria-hidden="true">‹</span>
            <span className="sr-only">Previous month</span>
          </Button>
          <FormField
            label="Month"
            type="month"
            max={thisMonth}
            value={month}
            onChange={(event) => choose(event.target.value)}
          />
          <Button
            variant="secondary"
            onClick={() => choose(addMonths(month, 1))}
            disabled={month >= thisMonth}
          >
            <span aria-hidden="true">›</span>
            <span className="sr-only">Next month</span>
          </Button>
        </div>
        <label className="flex min-h-10.5 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-green"
            checked={showInactive}
            onChange={(event) => setShowInactive(event.target.checked)}
          />
          Show inactive clients
        </label>
      </div>

      <DataPanel
        resource={view}
        isEmpty={(data) =>
          data.rows.length === 0 && !(showInactive && data.clients.some((c) => !c.is_active))
        }
        empty={
          noClients
            ? {
                title: "No clients yet",
                message: "Clients are needed for billing and for creating tasks.",
                icon: "₹",
                action: <Button onClick={() => setClientForm("new")}>Add your first client</Button>,
              }
            : { title: "No active clients", message: "Tick “Show inactive clients” to see others." }
        }
      >
        {(data) => {
          const listed = new Set(data.rows.map((row) => row.client_id));
          const hidden = showInactive
            ? data.clients.filter((c) => !c.is_active && !listed.has(c.id))
            : [];
          const editClient = (clientId: string, name: string) => {
            const client = data.clients.find((c) => c.id === clientId);
            return (
              client && (
                <Button variant="ghost" onClick={() => setClientForm(client)}>
                  Edit client<span className="sr-only">: {name}</span>
                </Button>
              )
            );
          };
          const inactiveTag = (
            <span className="ml-2 rounded-full bg-neutral-pale px-2 py-0.5 text-xs font-semibold text-neutral">
              Inactive
            </span>
          );

          return (
            <Table
              label={`Payments for ${formatMonth(month)}`}
              columns={["Client", "Expected", "Received", "Pending", "Status", "Actions"]}
            >
              {data.rows.map((row) => {
                const record = row.billing;
                return (
                  <Row key={`${month}-${row.client_id}`}>
                    <Cell label="Client" className="font-semibold text-ink">
                      {row.client_name}
                      {!row.client_is_active && inactiveTag}
                    </Cell>
                    {record ? (
                      <>
                        <Cell label="Expected" className="whitespace-nowrap">
                          {formatINR(record.expected_amount)}
                        </Cell>
                        <Cell label="Received">
                          <ReceivedCell
                            record={record}
                            clientName={row.client_name}
                            onSaved={applyRecord}
                          />
                        </Cell>
                        <Cell label="Pending" className="whitespace-nowrap">
                          {formatINR(record.pending_amount)}
                        </Cell>
                        <Cell label="Status">
                          <StatusPill status={record.payment_status} />
                        </Cell>
                      </>
                    ) : (
                      <Cell label="Billing" colSpan={4} className="text-muted">
                        No record for this month
                      </Cell>
                    )}
                    <Cell label="Actions">
                      <div className="flex flex-wrap justify-end gap-2 nav:justify-start">
                        <Button variant="secondary" onClick={() => setRecordFor(row)}>
                          {record ? "Edit record" : "Add record"}
                          <span className="sr-only">: {row.client_name}</span>
                        </Button>
                        {editClient(row.client_id, row.client_name)}
                      </div>
                    </Cell>
                  </Row>
                );
              })}
              {hidden.map((client) => (
                <Row key={client.id}>
                  <Cell label="Client" className="font-semibold text-ink">
                    {client.name}
                    {inactiveTag}
                  </Cell>
                  <Cell label="Billing" colSpan={4} className="text-muted">
                    No record for this month
                  </Cell>
                  <Cell label="Actions">{editClient(client.id, client.name)}</Cell>
                </Row>
              ))}
            </Table>
          );
        }}
      </DataPanel>

      {recordFor && (
        <RecordModal
          row={recordFor}
          month={month}
          onClose={() => setRecordFor(null)}
          onSaved={(record) => {
            applyRecord(record);
            toast.success("Billing record saved.");
          }}
          onConflict={view.reload}
        />
      )}
      {clientForm && (
        <ClientModal
          client={clientForm === "new" ? undefined : clientForm}
          onClose={() => setClientForm(null)}
          onSaved={() => {
            toast.success("Client saved.");
            view.reload();
          }}
        />
      )}
      {toast.node}
    </>
  );
}
