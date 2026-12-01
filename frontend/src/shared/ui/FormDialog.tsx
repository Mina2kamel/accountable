import * as Dialog from "@radix-ui/react-dialog";
import type { FormEventHandler, ReactNode } from "react";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  saving?: boolean;
  /** The id of the field to focus on open; otherwise the first field gets focus. */
  initialFocus?: string;
  children: ReactNode;
}

/** A form in a dialog over the page, with Save and Cancel. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  onSubmit,
  saving,
  initialFocus,
  children,
}: FormDialogProps) {
  const focusField = (event: Event) => {
    const field = initialFocus ? document.getElementById(initialFocus) : null;
    if (field) {
      event.preventDefault();
      field.focus();
    }
  };
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="dialog"
          aria-describedby={undefined}
          onOpenAutoFocus={focusField}
        >
          <Dialog.Title className="dialog-title">{title}</Dialog.Title>
          <form onSubmit={onSubmit} noValidate>
            <div className="dialog-body">{children}</div>
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button type="button" className="btn btn-quiet">
                  Cancel
                </button>
              </Dialog.Close>
              <button type="submit" className="btn" disabled={saving}>
                Save
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}

/** A label above its field, with the error next to it (V4). */
export function Field({ label, htmlFor, required, error, hint, children }: FieldProps) {
  return (
    <div className="field" data-invalid={error ? "true" : undefined}>
      <label htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="req" aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={`${htmlFor}-error`} role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="field-hint">{hint}</p>
      )}
    </div>
  );
}
