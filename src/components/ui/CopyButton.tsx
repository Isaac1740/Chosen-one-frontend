"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      // Unavailable on plain-HTTP origins other than localhost.
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div>
      <Button onClick={copy}>{state === "copied" ? "Copied" : label}</Button>
      <p role="status" className="mt-1.5 text-xs text-muted">
        {state === "copied" && "Link copied to the clipboard."}
        {state === "failed" && "Could not copy. Select the link and copy it by hand."}
      </p>
    </div>
  );
}
