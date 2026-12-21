import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // O projeto escreve JSX em arquivos .js (padrão do Next). O Vite só lê JSX
  // em .jsx, então avisamos que os .js de src/ e tests/ também têm JSX.
  oxc: {
    include: /(src|tests)[\\/].*\.jsx?$/,
    lang: "jsx",
    jsx: { runtime: "automatic" },
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.js"],
    include: ["src/**/*.test.{js,jsx}", "tests/**/*.test.{js,jsx}"],
    css: { modules: { classNameStrategy: "non-scoped" } },
  },
});
