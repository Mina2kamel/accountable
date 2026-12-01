import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { Toaster } from "sonner";
import { vi } from "vitest";

import { App } from "../App";

/** Render inside a fresh Query client and a router, starting at `path`. */
export function renderWithProviders(ui: ReactElement, path = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
      <Toaster />
    </QueryClientProvider>,
  );
}

/** Shows the router's current address, so a test can see where a click went. */
function Location() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname + location.search}</output>;
}

/** The whole app at `path`, as the browser would show it. */
export function renderApp(path: string) {
  return renderWithProviders(
    <>
      <App />
      <Routes>
        <Route path="*" element={<Location />} />
      </Routes>
    </>,
    path,
  );
}

type Handler = (method: string, path: string, body: unknown) => unknown;

/** Replace fetch with a fake API. Returns the mock so tests can see what was sent. */
export function fakeApi(handler: Handler) {
  const mock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    const result = await handler(method, url.replace(/^\/api/, ""), body);
    if (result instanceof Response) return result;
    return new Response(JSON.stringify(result ?? null), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

/** A fake API from a table of "METHOD /path" to a reply, or to a function of the request body.
 *  Anything not in the table gets a 404, so a test sees every request it didn't expect. */
export function fakeRoutes(routes: Record<string, unknown>) {
  return fakeApi((method, path, body) => {
    const key = `${method} ${path}`;
    if (!(key in routes)) return failure(404, `No fake for ${key}`);
    const reply = routes[key];
    return typeof reply === "function" ? reply(body) : reply;
  });
}

/** An error reply from the API. */
export const failure = (status: number, detail: unknown) =>
  new Response(JSON.stringify({ detail }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export const writes = (mock: ReturnType<typeof fakeApi>) =>
  mock.mock.calls.filter(([, init]) => init?.method && init.method !== "GET");
