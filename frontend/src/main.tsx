// Fonts are bundled, so nothing is fetched from the internet at run time (Decision 10).
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { Toaster } from "sonner";

import { App } from "./App";
import { isServerDown } from "./shared/api/client";
import { useTheme } from "./shared/lib/theme";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Local data changes only through this app, which refreshes after every save.
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => isServerDown(error) && count < 1,
    },
    mutations: { retry: false },
  },
});

/** Toasts follow the light or dark mode (G9). */
function Toasts() {
  const { theme } = useTheme();
  return (
    <Toaster
      position="bottom-right"
      theme={theme}
      toastOptions={{ style: { fontFamily: "var(--font-sans)" } }}
    />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <Toasts />
    </QueryClientProvider>
  </StrictMode>,
);
