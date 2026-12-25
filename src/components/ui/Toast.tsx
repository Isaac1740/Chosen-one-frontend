"use client";

import { cx } from "@/lib/cx";

export interface ToastProps {
  /** Nothing is shown while null. */
  message: string | null;
  tone?: "success" | "error";
  onDismiss: () => void;
}

/** The live region stays mounted so screen readers announce new messages. */
export function Toast({ message, tone = "success", onDismiss }: ToastProps) {
  return (
    <div
      aria-live={tone === "error" ? "assertive" : "polite"}
      className="fixed right-4 bottom-4 z-20 w-[min(380px,calc(100vw-2rem))]"
    >
      {message && (
        <div
          className={cx(
            "flex items-start gap-3 rounded-control border bg-paper px-4 py-3 text-sm shadow-toast",
            tone === "error" ? "border-red/25 text-red" : "border-green/25 text-green-dark",
          )}
        >
          <p className="flex-1">{message}</p>
          <button type="button" onClick={onDismiss} aria-label="Dismiss message" className="px-1">
            ×
          </button>
        </div>
      )}
    </div>
  );
}
