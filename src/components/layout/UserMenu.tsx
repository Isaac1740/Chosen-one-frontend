"use client";

import { useCurrentUser } from "@/lib/auth";

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : "";
  return `${words[0]?.[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

/** Who is signed in. */
export function UserMenu() {
  const user = useCurrentUser();
  if (!user) return null;

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="min-w-0 text-right leading-tight">
        <div className="truncate text-sm font-semibold">{user.name}</div>
        <div className="text-xs text-muted capitalize">{user.role}</div>
      </div>
      <div
        aria-hidden="true"
        className="grid size-8.5 shrink-0 place-items-center rounded-full border border-line bg-green-pale text-eyebrow font-bold text-green-dark"
      >
        {initials(user.name)}
      </div>
    </div>
  );
}
