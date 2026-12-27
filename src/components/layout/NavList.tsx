"use client";

import { useState } from "react";
import { useUnreadChat } from "@/components/chat/ChatProvider";
import { NavLink, navItemClasses } from "@/components/layout/NavLink";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAuth } from "@/lib/auth";
import { cx } from "@/lib/cx";
import { navItemsFor } from "@/lib/navigation";

/** Role-based links plus logout, shared by the sidebar and the mobile menu. */
export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const { unread } = useUnreadChat();
  const [confirming, setConfirming] = useState(false);
  if (!user) return null;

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
              onClick={() => setConfirming(true)}
              className={cx(navItemClasses, "text-body hover:bg-hover hover:text-ink")}
            >
              <span aria-hidden="true" className="grid w-5 place-items-center">
                ⏻
              </span>
              Logout
            </button>
          </li>
        </ul>
      </nav>
      {confirming && (
        <ConfirmDialog
          title="Log out?"
          confirmLabel="Log out"
          tone="primary"
          onConfirm={logout}
          onClose={() => setConfirming(false)}
        >
          You will need to enter your email and password to sign in again.
        </ConfirmDialog>
      )}
    </>
  );
}
