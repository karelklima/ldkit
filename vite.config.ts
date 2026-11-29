import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Not checked: the examples and benchmarks are separate projects, npm/ and
// www/dist/ are build output.
const IGNORE = ["examples/**", "performance/**", "npm/**", "www/dist/**"];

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
    // gfm.css is vendored from deno.land/x/gfm and kept byte-for-byte.
    ignorePatterns: [...IGNORE, "www/styles/gfm.css"],
    printWidth: 80,
  },
});
