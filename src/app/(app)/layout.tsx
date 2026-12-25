"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { ChatProvider } from "@/components/chat/ChatProvider";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/lib/auth";

/** The signed-in shell. The redirect is a convenience; the backend enforces access (UI-003). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, error, signedOutReason, refresh } = useAuth();
  const checkedPath = useRef(pathname);

  useEffect(() => {
    if (loading || error || user) return;
    router.replace(
      signedOutReason === "signed-out" ? "/login" : `/login?notice=${signedOutReason}`,
    );
  }, [loading, error, user, signedOutReason, router]);

  // UI-023: re-check on every page change, so a deactivated user is signed out promptly.
  useEffect(() => {
    if (checkedPath.current === pathname) return;
    checkedPath.current = pathname;
    void refresh();
  }, [pathname, refresh]);

  if (!user) {
    if (error) {
      return <ErrorState message={error.message} onRetry={() => window.location.reload()} />;
    }
    return <LoadingState />;
  }

  return (
    <ChatProvider key={user.id} userId={user.id}>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-control focus:bg-paper focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="min-h-dvh nav:ml-sidebar-narrow wide:ml-sidebar">
        <TopBar />
        <main
          id="content"
          tabIndex={-1}
          className="mx-auto w-full max-w-content px-4 py-7 max-[400px]:px-3 nav:px-6 wide:px-10 wide:py-9"
        >
          {children}
        </main>
      </div>
    </ChatProvider>
  );
}
