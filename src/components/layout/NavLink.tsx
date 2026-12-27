"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";

export const navItemClasses =
  "flex min-h-10.5 w-full items-center gap-2.5 rounded-control px-3 text-sm transition-colors";

export interface NavLinkProps {
  href: string;
  label: string;
  icon: string;
  /** Unread count; hidden when absent or 0. */
  badge?: number;
  onNavigate?: () => void;
}

export function NavLink({ href, label, icon, badge, onNavigate }: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cx(
        navItemClasses,
        active
          ? "bg-green-pale font-semibold text-green-dark"
          : "text-body hover:bg-hover hover:text-ink",
      )}
    >
      <span aria-hidden="true" className="grid w-5 place-items-center">
        {icon}
      </span>
      {label}
      {!!badge && (
        <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
          {badge > 99 ? "99+" : badge}
          <span className="sr-only"> unread</span>
        </span>
      )}
    </Link>
  );
}
