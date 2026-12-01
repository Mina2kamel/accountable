// ESLint for the frontend, the end-to-end tests and the scripts. Formatting is Prettier's job, so
// eslint-config-prettier switches off the rules that would fight it.
import { fileURLToPath } from "node:url";

import { includeIgnoreFile } from "@eslint/compat";
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  includeIgnoreFile(fileURLToPath(new URL(".gitignore", import.meta.url))),
  // Course material and the docs' mockups aren't part of the app.
  { ignores: ["course/", "community_contributions/", "docs/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["frontend/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: [
      "e2e/**/*.ts",
      "*.config.{ts,mjs}",
      "frontend/*.config.ts",
      "scripts/**/*.mjs",
      ".claude/hooks/*.mjs",
    ],
    languageOptions: { globals: globals.node },
  },
  { rules: { complexity: ["error", 15] } },
  prettier,
);
