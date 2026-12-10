import { useEffect, useRef } from 'react';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modal confirmation using the native <dialog> (showModal), so the browser
 * provides the focus trap, inert background and Escape-to-cancel. Render it
 * only while it should be open. Initial focus is on Cancel, the safe choice.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Close the native dialog before telling the parent. While a modal dialog
  // is open the rest of the page is inert, so the parent couldn't move focus
  // back to the page (found by the browser tests in T11).
  const closeThen = (handler: () => void) => () => {
    dialogRef.current?.close();
    handler();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="dialog-title"
      aria-describedby="dialog-message"
      onCancel={(event) => {
        // Escape: close it ourselves so React state stays in step.
        event.preventDefault();
        closeThen(onCancel)();
      }}
    >
      <h2 id="dialog-title" className="dialog__title">
        {title}
      </h2>
      <p id="dialog-message" className="dialog__message">
        {message}
      </p>
      <div className="dialog__actions">
        <button
          ref={cancelRef}
          type="button"
          className="button button--secondary"
          onClick={closeThen(onCancel)}
        >
          Cancel
        </button>
        <button
          type="button"
          className="button button--primary"
          onClick={closeThen(onConfirm)}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
