// Typed fetch for the backend's JSON API, with one way of handling errors.

export const SERVER_DOWN_MESSAGE = "Can't reach Accountable's server.";

/** The backend didn't answer at all (not running, or the proxy couldn't reach it). */
export class ServerDownError extends Error {
  constructor() {
    super(SERVER_DOWN_MESSAGE);
    this.name = "ServerDownError";
  }
}

export interface FieldError {
  field: string;
  message: string;
}

/** The backend answered with an error, such as 404 or 422. */
export class ApiError extends Error {
  status: number;
  fieldErrors: FieldError[];

  constructor(status: number, message: string, fieldErrors: FieldError[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Detail = string | { loc?: (string | number)[]; msg?: string }[];

function readDetail(status: number, detail: Detail | undefined): ApiError {
  if (Array.isArray(detail)) {
    const fieldErrors = detail.map((d) => ({
      field: String(d.loc?.[d.loc.length - 1] ?? ""),
      message: (d.msg ?? "Not valid").replace(/^Value error, /, ""),
    }));
    return new ApiError(status, fieldErrors[0]?.message ?? "Something went wrong", fieldErrors);
  }
  return new ApiError(status, detail ?? "Something went wrong");
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ServerDownError();
  }
  // Vite's proxy answers 502/503/504 when the backend isn't there.
  if (response.status >= 502 && response.status <= 504) throw new ServerDownError();
  if (response.status === 204) return undefined as T;
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    if (!response.ok) throw new ServerDownError();
    data = undefined;
  }
  if (!response.ok) throw readDetail(response.status, (data as { detail?: Detail })?.detail);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: (path: string) => request<void>("DELETE", path),
};

export function isServerDown(error: unknown): boolean {
  return error instanceof ServerDownError;
}

/** A short message for a toast. */
export function errorMessage(error: unknown): string {
  if (error instanceof ServerDownError) return SERVER_DOWN_MESSAGE;
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Try again.";
}
