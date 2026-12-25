import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

const VARIANTS = {
  primary: "border-green bg-green text-white shadow-button hover:bg-green-dark",
  secondary: "border-field bg-paper text-body hover:bg-hover",
  danger: "border-red bg-red text-white hover:brightness-90",
  ghost: "border-transparent bg-transparent text-body hover:bg-hover hover:text-ink",
};

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: keyof typeof VARIANTS;
}

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex min-h-10.5 items-center justify-center gap-2 rounded-control border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
