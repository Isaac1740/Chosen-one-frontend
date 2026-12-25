"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/lib/auth";

/** UI-004: what an employee sees on a direct visit to an admin page. Convenience only. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  if (isAdmin) return children;

  return (
    <EmptyState
      icon="!"
      title="Not authorised"
      message="This page is for admins only."
      action={
        <Link href="/dashboard" className="font-semibold text-green underline">
          Back to the dashboard
        </Link>
      }
    />
  );
}
