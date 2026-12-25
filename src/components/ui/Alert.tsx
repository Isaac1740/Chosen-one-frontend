import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export function Alert({ tone, children }: { tone: "error" | "info"; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "rounded-control px-3 py-2.5 text-sm",
        tone === "error" ? "bg-red-pale text-red" : "bg-green-pale text-green-dark",
      )}
    >
      {children}
    </div>
  );
}
