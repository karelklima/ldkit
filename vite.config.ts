import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Not checked from the repository root: the website has its own config,
// the examples and benchmarks are separate projects, npm/ is build output.
const IGNORE = ["www/**", "examples/**", "performance/**", "npm/**"];

// Deno scripts, excluded in tsconfig.json too
const DENO_SCRIPTS = [
  "scripts/dnt.ts",
  "scripts/generate_api.ts",
  "scripts/extract_namespace.ts",
];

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
  lint: {
    ignorePatterns: [...IGNORE, ...DENO_SCRIPTS],
    // Type-aware rules plus a full type check (tsrs) as part of `vp check`.
    options: { typeAware: true, typeCheck: true },
  },
  fmt: {
    ignorePatterns: IGNORE,
    printWidth: 80,
  },
});
