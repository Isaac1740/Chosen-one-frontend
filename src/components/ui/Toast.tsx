"use client";

import { useCallback, useEffect, useState } from "react";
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

export interface ToastState {
  message: string;
  tone: "success" | "error";
}

/** Success messages dismiss themselves; errors stay until closed. */
export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    if (toast?.tone !== "success") return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const success = useCallback((message: string) => setToast({ message, tone: "success" }), []);
  const failure = useCallback((message: string) => setToast({ message, tone: "error" }), []);

  return {
    success,
    failure,
    node: (
      <Toast message={toast?.message ?? null} tone={toast?.tone} onDismiss={() => setToast(null)} />
    ),
  };
}
