const js = require("@eslint/js");
const jsxA11y = require("eslint-plugin-jsx-a11y");
const reactHooks = require("eslint-plugin-react-hooks");
const tseslint = require("typescript-eslint");

module.exports = tseslint.config(
  {
    ignores: ["dist/**", "node_modules/**"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      {
        plugins: { "react-hooks": reactHooks },
        rules: reactHooks.configs.recommended.rules,
      },
      jsxA11y.flatConfigs.recommended,
    ],
  },
);
