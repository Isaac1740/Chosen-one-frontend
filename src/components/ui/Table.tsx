import type { ReactNode } from "react";

export interface TableProps {
  /** Accessible name for the table. */
  label: string;
  columns: readonly string[];
  /** <tr> rows. */
  children: ReactNode;
}

/** Scrolls sideways on narrow screens (UI-031). */
export function Table({ label, columns, children }: TableProps) {
  return (
    <div className="overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
      <table aria-label={label} className="w-full border-collapse text-left text-sm text-body">
        <thead className="bg-surface">
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className="h-10 px-4 text-eyebrow font-bold whitespace-nowrap text-muted uppercase"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-surface">
          {children}
        </tbody>
      </table>
    </div>
  );
}
