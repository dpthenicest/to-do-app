"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

interface ConfirmFormProps {
  action: (formData: FormData) => void | Promise<void>;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  className?: string;
  /** Form fields (e.g. hidden inputs) submitted on confirm. */
  fields?: ReactNode;
  /** Trigger button contents. */
  children: ReactNode;
  triggerClassName?: string;
  triggerAriaLabel?: string;
}

function ModalActions({
  confirmLabel,
  cancelLabel,
  onCancel,
}: {
  confirmLabel: string;
  cancelLabel: string;
  onCancel: () => void;
}) {
  const { pending } = useFormStatus();

  return (
    <div className="mt-5 flex flex-wrap justify-end gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={onCancel}
        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
      >
        {cancelLabel}
      </button>
      <button
        type="submit"
        disabled={pending}
        autoFocus
        className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
      >
        {pending ? "Deleting…" : confirmLabel}
      </button>
    </div>
  );
}

export default function ConfirmForm({
  action,
  title = "Confirm deletion",
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  className,
  fields,
  children,
  triggerClassName,
  triggerAriaLabel,
}: ConfirmFormProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={triggerAriaLabel}
        className={triggerClassName}
      >
        {children}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-900"
          >
            <h2
              id={titleId}
              className="text-lg font-semibold text-gray-900 dark:text-gray-100"
            >
              {title}
            </h2>
            <p
              id={descId}
              className="mt-2 break-words text-sm text-gray-600 dark:text-gray-400"
            >
              {message}
            </p>

            <form action={action}>
              {fields}
              <ModalActions
                confirmLabel={confirmLabel}
                cancelLabel={cancelLabel}
                onCancel={() => setOpen(false)}
              />
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
