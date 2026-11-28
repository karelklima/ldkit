import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    // Tests import the library by its package name, as its users do.
    alias: [
      { find: /^ldkit$/, replacement: source("./mod.ts") },
      { find: /^ldkit\/namespaces$/, replacement: source("./namespaces.ts") },
      { find: /^ldkit\/rdf$/, replacement: source("./rdf.ts") },
      { find: /^ldkit\/sparql$/, replacement: source("./sparql.ts") },
    ],
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
