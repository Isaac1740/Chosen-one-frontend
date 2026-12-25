import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      // 16px on narrow screens stops iOS from zooming on focus.
      className={cx(
        "min-h-10.5 w-full rounded-control border border-field bg-paper px-3 text-[1rem] text-ink placeholder:text-muted aria-invalid:border-red nav:text-base",
        className,
      )}
      {...props}
    />
  );
}
