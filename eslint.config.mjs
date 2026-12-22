import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  { ignores: [".next/**", ".next-*/**", "node_modules/**", "test-results*/**", "playwright-report/**", "packages/ui/storybook-static/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // The library must work without this app.
    files: ["packages/ui/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["**/app/**", "**/lib/**"], message: "The library can't depend on the app. Pass it in as a prop." }] },
      ],
    },
  },
];

export default eslintConfig;
