"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

export interface ModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A native modal <dialog>, open for as long as it is mounted. The browser traps focus, closes on
 * Escape, and returns focus to the trigger when the dialog closes.
 */
export function Modal({ title, description, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  // Layout effect so that close() runs while the dialog is still in the document.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      // The close event is asynchronous: ignore one that arrives after a re-open (Strict Mode).
      onClose={() => !ref.current?.open && onClose()}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="m-auto max-h-[90vh] w-[min(520px,calc(100vw-2rem))] overflow-auto rounded-modal border border-line bg-paper p-0 text-left text-ink shadow-modal backdrop:bg-ink/45"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          {description && (
            <p id={descriptionId} className="mt-1 text-xs text-muted">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="size-8 shrink-0 rounded-lg bg-neutral-pale text-lg text-neutral"
        >
          ×
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
