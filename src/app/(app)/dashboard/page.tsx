"use client";

import { PageHeading } from "@/components/ui/PageHeading";
import { useCurrentUser } from "@/lib/auth";

/** Phase 6 stub; Phase 7 replaces it. */
export default function DashboardPage() {
  const user = useCurrentUser();
  if (!user) return null;

  return (
    <>
      <PageHeading eyebrow="Production overview" title="Dashboard" />
      <div className="rounded-card border border-line bg-paper p-5 break-words">
        Logged in as {user.name} ({user.role})
      </div>
    </>
  );
}
