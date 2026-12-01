import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";

import { ApiError, errorMessage } from "../api/client";

/** Empty text means "not given". */
export function blankToNull(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : trimmed;
}

// Same rule as the backend (V3).
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Put the server's field errors next to their fields; anything else goes in a toast. */
export function showSaveError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: string[],
) {
  if (error instanceof ApiError && error.fieldErrors.length) {
    let shown = false;
    for (const fe of error.fieldErrors) {
      if (fields.includes(fe.field)) {
        setError(fe.field as Path<T>, { message: fe.message });
        shown = true;
      }
    }
    if (shown) return;
  }
  toast.error(`Couldn't save. ${errorMessage(error)}`);
}
