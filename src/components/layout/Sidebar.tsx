import { Brand } from "@/components/layout/Brand";
import { NavList } from "@/components/layout/NavList";

/** Desktop navigation. Below the `nav` breakpoint MobileNav replaces it. */
export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-sidebar-narrow flex-col overflow-y-auto border-r border-line bg-surface px-4 pt-7 pb-4 nav:flex wide:w-sidebar">
      <Brand />
      <p
        aria-hidden="true"
        className="mx-3 mt-9 mb-2.5 text-eyebrow font-bold text-muted uppercase"
      >
        Workspace
      </p>
      <NavList />
    </aside>
  );
}
