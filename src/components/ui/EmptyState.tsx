import type { ReactNode } from "react";

export interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, icon = "✦", action }: EmptyStateProps) {
  return (
    <div className="px-5 py-14 text-center">
      <div
        aria-hidden="true"
        className="mx-auto mb-3 grid size-11 place-items-center rounded-card bg-green-pale text-xl text-green"
      >
        {icon}
      </div>
      <p className="font-semibold">{title}</p>
      {message && <p className="mt-1.5 text-sm text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
