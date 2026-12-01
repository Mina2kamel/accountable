import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? "8000";

// Say plainly where to open the app once the dev server is up (G1).
function announce(): Plugin {
  return {
    name: "accountable-announce",
    configureServer(server) {
      server.httpServer?.once("listening", () => {
        const address = server.httpServer?.address();
        const port = typeof address === "object" && address ? address.port : 5173;
        setTimeout(() => {
          console.log(
            `\n  Accountable is running. Open http://localhost:${port} in your browser.\n`,
          );
        }, 50);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), announce()],
  server: {
    port: 5173,
    proxy: { "/api": { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false } },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**"],
      reporter: ["text-summary"],
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
    },
  },
});
