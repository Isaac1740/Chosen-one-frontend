import type { Role } from "@/lib/api";

const GUIDES: Record<Role, readonly (readonly [topic: string, text: string])[]> = {
  admin: [
    ["Tasks", "Use “+ New task” on the Dashboard to assign work. Edit or delete it from its row."],
    ["Alerts", "Press “Enable notifications” to hear when a task is marked done."],
    ["Submit", "When a task is Done, press Submit to move it to the Submitted page."],
    ["Restore", "Tick “Show deleted” to bring back a deleted task."],
    ["Employees", "Invite an employee, then send them the link yourself. No email is sent."],
    ["Passwords", "On Employees, press “Reset password” and send them the link."],
    ["Payments", "Add a client, pick a month, then add its record."],
  ],
  employee: [
    ["Your tasks", "The Dashboard lists your work, earliest due first."],
    ["Alerts", "Press “Enable notifications” on the Dashboard to hear about new tasks."],
    ["Progress", "Press “Move to next stage”: Script writing → Shooting → Editing → Done."],
    ["Changes", "A Done task can go back to Editing until an admin submits it."],
    ["Submitted", "See your handed-over work on the Submitted page."],
    ["Chat", "Message the team from the Chat page."],
  ],
};

const ID = "user-guide";

/**
 * A short how-to for the signed-in role, opened from the top bar. The native popover closes on
 * Escape and on a click outside.
 */
export function UserGuide({ role }: { role: Role }) {
  return (
    <>
      <button
        type="button"
        popoverTarget={ID}
        aria-label="User guide"
        title="User guide"
        className="grid size-8.5 shrink-0 place-items-center rounded-full border border-line bg-paper text-sm font-bold text-ink hover:bg-hover"
      >
        <span aria-hidden="true">?</span>
      </button>
      <div
        id={ID}
        popover="auto"
        role="dialog"
        aria-labelledby={`${ID}-title`}
        className="inset-auto top-16 right-3 m-0 max-h-[calc(100dvh-5rem)] w-[min(300px,calc(100vw-1.5rem))] overflow-auto rounded-card border border-line bg-paper p-4 text-ink shadow-modal nav:top-20 nav:right-6 wide:right-10"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id={`${ID}-title`} className="text-sm font-bold">
            {role === "admin" ? "Admin guide" : "Employee guide"}
          </h2>
          <button
            type="button"
            popoverTarget={ID}
            popoverTargetAction="hide"
            aria-label="Close guide"
            className="size-7 shrink-0 rounded-lg bg-neutral-pale text-neutral"
          >
            ×
          </button>
        </div>
        <dl className="grid gap-2.5">
          {GUIDES[role].map(([topic, text]) => (
            <div key={topic}>
              <dt className="text-xs font-semibold">{topic}</dt>
              <dd className="text-xs text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
