"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Panel";
import { enablePush, pushState, type PushState } from "@/lib/push";

const MESSAGES = {
  off: "Get a notification on this device when a task is assigned to you.",
  blocked: "Notifications are blocked. Allow them for this site in your browser settings.",
  "needs-install":
    "To get task notifications on iPhone or iPad, tap Share, then Add to Home Screen, and open the app from there (iOS 16.4 or later).",
};

/** Shown until this device receives task notifications. */
export function NotificationPrompt() {
  const [state, setState] = useState<PushState>("unavailable");
  const [publicKey, setPublicKey] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    pushState().then(
      (result) => {
        setState(result.state);
        setPublicKey(result.publicKey);
      },
      // Notifications are an extra: the dashboard works without them.
      () => {},
    );
  }, []);

  if (state === "unavailable" || state === "on") return null;

  return (
    <div className="mb-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm">{MESSAGES[state]}</p>
          {state === "off" && (
            <Button
              onClick={() => {
                setFailed(false);
                enablePush(publicKey).then(setState, () => setFailed(true));
              }}
            >
              Enable notifications
            </Button>
          )}
          {failed && (
            <p role="alert" className="w-full text-xs text-red">
              Could not turn on notifications. Please try again.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
