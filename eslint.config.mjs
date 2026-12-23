import astro from "eslint-plugin-astro";
import tseslint from "@typescript-eslint/eslint-plugin";
import prettier from "eslint-config-prettier";

export default [
  {
    ignores: ["dist", ".astro", ".vercel", "node_modules", "public"],
  },

  // Règles TypeScript recommandées, appliquées aussi aux .js, .mjs et .astro.
  ...tseslint.configs["flat/recommended"],

  // Après TypeScript : fournit l’analyseur des fichiers .astro.
  ...astro.configs.recommended,

  {
    files: ["**/*.{js,mjs,ts,astro}"],
    rules: {
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-constant-condition": "error",
      "no-debugger": "error",
      "no-dupe-else-if": "error",
      "no-empty": "error",
      "no-fallthrough": "error",
      "no-self-assign": "error",
      "no-unsafe-finally": "error",
      "no-useless-escape": "error",
      "no-var": "error",
      "prefer-const": "error",
    },
  },

  // Règles qui ont besoin des types : une promesse oubliée masque ses erreurs.
  {
    files: ["src/**/*.ts"],
    languageOptions: {
      parserOptions: {
        project: "./tsconfig.json",
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/await-thenable": "error",
    },
  },

  prettier,
];
