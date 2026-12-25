import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

// 16px on narrow screens stops iOS from zooming on focus.
export const controlClasses =
  "min-h-10.5 w-full min-w-0 rounded-control border border-field bg-paper px-3 text-[1rem] text-ink placeholder:text-muted aria-invalid:border-red disabled:cursor-not-allowed disabled:opacity-60 nav:text-base";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(controlClasses, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx(controlClasses, className)} {...props} />;
}

export function TextArea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(controlClasses, "min-h-24 py-2", className)} {...props} />;
}
