import type { Role } from "@/lib/api";

export interface NavItem {
  href: string;
  label: string;
  /** Shown as decoration only. */
  icon: string;
  roles: readonly Role[];
}

const ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "▦", roles: ["admin", "employee"] },
  { href: "/employees", label: "Employees", icon: "☺", roles: ["admin"] },
  { href: "/payments", label: "Payments", icon: "₹", roles: ["admin"] },
  { href: "/submitted", label: "Submitted", icon: "✓", roles: ["admin", "employee"] },
  { href: "/chat", label: "Chat", icon: "✉", roles: ["admin", "employee"] },
];

export function navItemsFor(role: Role): NavItem[] {
  return ITEMS.filter((item) => item.roles.includes(role));
}
