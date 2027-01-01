"use client";

import { createContext, use, useCallback, useRef, useState, type ReactNode } from "react";

type ConfirmOptions = {
  title: string;
  message?: string;
  /** Label for the action button, e.g. "Delete trip". */
  confirmLabel: string;
  /** Red action button for delete/leave/remove. Default true. */
  destructive?: boolean;
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

/** A styled replacement for window.confirm(): `if (!(await confirm({...}))) return;` */
export function useConfirm(): Confirm {
  const confirm = use(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return confirm;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resolveRef = useRef<((ok: boolean) => void) | null>(null);
  const frameRef = useRef<number | null>(null);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);

  const confirm = useCallback<Confirm>((next) => {
    resolveRef.current?.(false); // a second confirm cancels the first
    setOptions(next);
    // showModal() traps focus, makes the page inert and closes on Escape.
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      if (!dialogRef.current?.open) dialogRef.current?.showModal();
    });
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);

  function finish(ok: boolean) {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    resolveRef.current?.(ok);
    resolveRef.current = null;
    dialogRef.current?.close();
  }

  const destructive = options?.destructive ?? true;

  return (
    <ConfirmContext value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        className="dialog"
        aria-labelledby="confirm-title"
        aria-describedby={options?.message ? "confirm-message" : undefined}
        // Escape counts as Cancel. (Not onClose: that event arrives late and would cancel a confirm opened right after.)
        onCancel={(e) => {
          e.preventDefault();
          finish(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) finish(false); // click on the backdrop
        }}
      >
        {options && (
          <div className="dialog-body">
            <h2 id="confirm-title">{options.title}</h2>
            {options.message && (
              <p id="confirm-message" className="muted">
                {options.message}
              </p>
            )}
            <div className="dialog-actions">
              {/* Cancel first and focused by default, so Enter never deletes by accident. */}
              <button type="button" className="button secondary" onClick={() => finish(false)} autoFocus>
                Cancel
              </button>
              <button
                type="button"
                className={destructive ? "button destructive" : "button"}
                onClick={() => finish(true)}
              >
                {options.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext>
  );
}
