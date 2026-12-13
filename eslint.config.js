import js from "@eslint/js"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import globals from "globals"
import tseslint from "typescript-eslint"

export default tseslint.config(
  {
    ignores: ["dist", "node_modules", "Untitled", "scripts"]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser }
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh
    },
    rules: {
      ...(reactHooks.configs.recommended?.rules ?? {}),
      ...(reactRefresh.configs.recommended?.rules ?? {}),
      "@typescript-eslint/no-explicit-any": "off",
      eqeqeq: ["error", "always"],
      quotes: ["error", "double"],
      semi: ["error", "never"],
      indent: ["error", 2],
      "object-curly-spacing": ["error", "always"]
    }
  },
  {
    files: ["src/plugin/**/*.ts"],
    languageOptions: {
      globals: { ...globals.browser, figma: "readonly", __html__: "readonly" }
    }
  }
)