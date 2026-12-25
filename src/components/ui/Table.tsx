import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface TableProps {
  /** Accessible name for the table. */
  label: string;
  columns: readonly string[];
  /** <Row> elements. */
  children: ReactNode;
}

/**
 * A table on wide screens; below the `nav` breakpoint each row becomes a card (UI-031).
 * Explicit roles keep the table semantics once CSS changes the display type.
 */
export function Table({ label, columns, children }: TableProps) {
  return (
    <div className="nav:overflow-x-auto">
      <table
        role="table"
        aria-label={label}
        className="w-full border-collapse text-left text-sm text-body max-nav:block"
      >
        <thead role="rowgroup" className="bg-surface max-nav:sr-only">
          <tr role="row">
            {columns.map((column) => (
              <th
                key={column}
                role="columnheader"
                scope="col"
                className="h-10 px-3 text-eyebrow font-bold whitespace-nowrap text-muted uppercase"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-nav:block">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function Row({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      role="row"
      className={cx(
        "border-t border-line max-nav:block max-nav:p-3 nav:hover:bg-surface",
        className,
      )}
      {...props}
    />
  );
}

/** `label` repeats the column heading for the card layout. */
export function Cell({
  label,
  className,
  children,
  ...props
}: ComponentProps<"td"> & { label: string }) {
  return (
    <td
      role="cell"
      data-label={label}
      className={cx(
        "px-3 py-3 align-middle max-nav:flex max-nav:items-center max-nav:justify-between max-nav:gap-3 max-nav:px-0 max-nav:py-1 max-nav:before:shrink-0 max-nav:before:text-eyebrow max-nav:before:font-bold max-nav:before:text-muted max-nav:before:uppercase max-nav:before:content-[attr(data-label)]",
        className,
      )}
      {...props}
    >
      <div className="min-w-0 break-words max-nav:text-right">{children}</div>
    </td>
  );
}
