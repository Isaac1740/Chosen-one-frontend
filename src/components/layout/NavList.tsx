"use client";

import { useState } from "react";
import { useUnreadChat } from "@/components/chat/ChatProvider";
import { NavLink, navItemClasses } from "@/components/layout/NavLink";
import { Toast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cx } from "@/lib/cx";
import { navItemsFor } from "@/lib/navigation";

/** Role-based links plus logout, shared by the sidebar and the mobile menu. */
export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const { unread } = useUnreadChat();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  async function handleLogout() {
    setBusy(true);
    setError(null);
    try {
      await logout();
    } catch (cause) {
      const detail = cause instanceof ApiError ? ` ${cause.message}` : "";
      setError(`You are still signed in: logging out failed.${detail}`);
      setBusy(false);
    }
  }

  return (
    <>
      <nav aria-label="Main">
        <ul className="grid gap-1">
          {navItemsFor(user.role).map((item) => (
            <li key={item.href}>
              <NavLink
                {...item}
                badge={item.href === "/chat" ? unread : undefined}
                onNavigate={onNavigate}
              />
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={handleLogout}
              disabled={busy}
              className={cx(navItemClasses, "text-body hover:bg-hover hover:text-ink")}
            >
              <span aria-hidden="true" className="grid w-5 place-items-center">
                ⏻
              </span>
              {busy ? "Logging out…" : "Logout"}
            </button>
          </li>
        </ul>
      </nav>
      <Toast tone="error" message={error} onDismiss={() => setError(null)} />
    </>
  );
}
