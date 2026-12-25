"use client";

import { useEffect, useRef, useState } from "react";
import { Brand } from "@/components/layout/Brand";
import { NavList } from "@/components/layout/NavList";

// Keep in step with --breakpoint-nav in globals.css.
const DESKTOP_QUERY = "(min-width: 47.5rem)";

/** Menu button and slide-in drawer for narrow screens (UI-031). */
export function MobileNav() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();

  function show() {
    ref.current?.showModal();
    setOpen(true);
  }

  // Do not leave a modal open over the desktop layout after a resize or rotation.
  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => query.matches && ref.current?.close();
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="nav:hidden">
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open menu"
        className="grid size-10 place-items-center rounded-control border border-field bg-paper text-lg"
      >
        <span aria-hidden="true">☰</span>
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        // A click on the backdrop targets the dialog element itself.
        onClick={(event) => event.target === ref.current && close()}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-[min(280px,85vw)] border-r border-line bg-surface p-0 text-ink backdrop:bg-ink/45"
      >
        <div className="flex min-h-full flex-col px-3 py-4">
          <div className="mb-6 flex items-center justify-between gap-2">
            <Brand />
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="size-8 shrink-0 rounded-lg bg-neutral-pale text-lg text-neutral"
            >
              ×
            </button>
          </div>
          <NavList onNavigate={close} />
        </div>
      </dialog>
    </div>
  );
}
