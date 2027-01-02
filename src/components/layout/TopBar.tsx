"use client";

import { usePathname } from "next/navigation";
import { MobileNav } from "@/components/layout/MobileNav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { UserGuide } from "@/components/layout/UserGuide";
import { UserMenu } from "@/components/layout/UserMenu";
import { useCurrentUser } from "@/lib/auth";
import { navItemsFor } from "@/lib/navigation";

export function TopBar() {
  const user = useCurrentUser();
  const pathname = usePathname();
  const current = user && navItemsFor(user.role).find((item) => pathname.startsWith(item.href));

  return (
    <header className="flex min-h-15 items-center justify-between gap-4 border-b border-line bg-paper px-4 nav:min-h-18.5 nav:px-6 wide:px-10">
      <MobileNav />
      <p className="hidden text-xs text-muted nav:block">
        Workspace <span aria-hidden="true">/</span>{" "}
        <strong className="font-semibold text-ink">
          {current?.label ?? (pathname.startsWith("/tasks/") ? "Task" : "")}
        </strong>
      </p>
      <div className="ml-auto flex items-center gap-3">
        {user && <UserGuide role={user.role} />}
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
