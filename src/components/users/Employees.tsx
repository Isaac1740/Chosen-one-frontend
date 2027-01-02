"use client";

import { useState } from "react";
import { InvitationLink } from "@/components/users/InvitationLink";
import { InviteModal } from "@/components/users/InviteModal";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataPanel } from "@/components/ui/Panel";
import { Cell, Row, Table } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { users, type Invitation, type ManagedUser } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { cx } from "@/lib/cx";
import { useResource } from "@/lib/useResource";

type Action = "revoke" | "deactivate" | "reactivate";

const ACTIONS = {
  revoke: {
    title: "Revoke invitation?",
    button: "Revoke invitation",
    tone: "danger",
    run: users.revokeInvitation,
    done: "Invitation revoked.",
    body: (name: string) =>
      `The link sent to ${name} will stop working and the pending account is removed.`,
  },
  deactivate: {
    title: "Deactivate employee?",
    button: "Deactivate",
    tone: "danger",
    run: users.deactivate,
    done: "Employee deactivated.",
    body: (name: string) =>
      `${name} will be signed out and unable to log in. Their open tasks stay assigned to them until you reassign them.`,
  },
  reactivate: {
    title: "Reactivate employee?",
    button: "Reactivate",
    tone: "primary",
    run: users.reactivate,
    done: "Employee reactivated.",
    body: (name: string) => `${name} will be able to log in again with their existing password.`,
  },
} as const;

function statusOf(user: ManagedUser) {
  if (user.pending) return ["Pending invitation", "bg-orange-pale text-orange"] as const;
  if (!user.is_active) return ["Deactivated", "bg-neutral-pale text-neutral"] as const;
  return ["Active", "bg-green-pale text-green-dark"] as const;
}

export function Employees() {
  const list = useResource(users.list);
  const [inviting, setInviting] = useState(false);
  const [resent, setResent] = useState<Invitation | null>(null);
  const [reset, setReset] = useState<Invitation | null>(null);
  const [confirm, setConfirm] = useState<{ action: Action; user: ManagedUser } | null>(null);
  const toast = useToast();

  async function resend(user: ManagedUser) {
    try {
      setResent(await users.resendInvitation(user.id));
    } catch (cause) {
      toast.failure(toApiError(cause).message);
    }
    list.reload();
  }

  async function resetPassword(user: ManagedUser) {
    try {
      setReset(await users.resetPasswordLink(user.id));
    } catch (cause) {
      toast.failure(toApiError(cause).message);
      list.reload();
    }
  }

  function actions(user: ManagedUser) {
    if (user.role === "admin") {
      return <span className="text-xs text-muted">Managed from the command line</span>;
    }
    const button = (label: string, onClick: () => void, danger = false) => (
      <Button variant="secondary" className={cx(danger && "text-red")} onClick={onClick}>
        {label}
        <span className="sr-only">: {user.name}</span>
      </Button>
    );
    if (user.pending) {
      return (
        <>
          {button("Resend link", () => resend(user))}
          {button("Revoke", () => setConfirm({ action: "revoke", user }), true)}
        </>
      );
    }
    if (!user.is_active) {
      return button("Reactivate", () => setConfirm({ action: "reactivate", user }));
    }
    return (
      <>
        {button("Reset password", () => resetPassword(user))}
        {button("Deactivate", () => setConfirm({ action: "deactivate", user }), true)}
      </>
    );
  }

  const action = confirm && ACTIONS[confirm.action];

  return (
    <>
      <PageHeading
        title="Employees"
        actions={<Button onClick={() => setInviting(true)}>+ Invite employee</Button>}
      />
      <DataPanel
        resource={list}
        isEmpty={(rows) => rows.length === 0}
        empty={{ title: "No accounts yet" }}
      >
        {(rows) => (
          <Table label="Accounts" columns={["Name", "Email", "Role", "Status", "Actions"]}>
            {rows.map((user) => {
              const [status, colors] = statusOf(user);
              return (
                <Row key={user.id} className={cx(user.pending && "bg-orange-pale/30")}>
                  <Cell label="Name" className="font-semibold text-ink">
                    {user.name}
                  </Cell>
                  <Cell label="Email" className="break-all">
                    {user.email}
                  </Cell>
                  <Cell label="Role" className="capitalize">
                    {user.role}
                  </Cell>
                  <Cell label="Status">
                    <span
                      className={cx(
                        "inline-block rounded-full px-2 py-1 text-xs font-semibold",
                        colors,
                      )}
                    >
                      {status}
                    </span>
                  </Cell>
                  <Cell label="Actions">
                    <div className="flex flex-wrap justify-end gap-2 nav:justify-start">
                      {actions(user)}
                    </div>
                  </Cell>
                </Row>
              );
            })}
          </Table>
        )}
      </DataPanel>

      {inviting && <InviteModal onClose={() => setInviting(false)} onInvited={list.reload} />}
      {resent && (
        <Modal
          title="New invitation link"
          description="The previous link no longer works."
          onClose={() => setResent(null)}
        >
          <InvitationLink invitation={resent} />
        </Modal>
      )}
      {reset && (
        <Modal
          title="Password reset link"
          description="Their current password works until they use it."
          onClose={() => setReset(null)}
        >
          <InvitationLink invitation={reset} reset />
        </Modal>
      )}
      {confirm && action && (
        <ConfirmDialog
          title={action.title}
          confirmLabel={action.button}
          tone={action.tone}
          onClose={() => setConfirm(null)}
          onConfirm={async () => {
            await action.run(confirm.user.id);
            toast.success(action.done);
            list.reload();
          }}
        >
          {action.body(confirm.user.name)}
        </ConfirmDialog>
      )}
      {toast.node}
    </>
  );
}
