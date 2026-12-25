import type { ReactNode } from "react";

export interface PageHeadingProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  /** Page-level buttons, shown at the right. */
  actions?: ReactNode;
}

export function PageHeading({ title, eyebrow, subtitle, actions }: PageHeadingProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-eyebrow font-bold text-green uppercase">{eyebrow}</p>}
        <h1 className="text-title font-semibold break-words">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
