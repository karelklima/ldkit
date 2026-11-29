import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Not checked: the examples and benchmarks are separate projects, npm/,
// dist/ and www/dist/ are build output.
const IGNORE = [
  "examples/**",
  "performance/**",
  "npm/**",
  "dist/**",
  "www/dist/**",
];

// Deno scripts, excluded in tsconfig.json too
const DENO_SCRIPTS = [
  "scripts/dnt.ts",
  "scripts/generate_api.ts",
  "scripts/extract_namespace.ts",
];

// Public entry points of the package: sub-path → source file name
const ENTRY_POINTS = {
  ".": "mod",
  "./namespaces": "namespaces",
  "./rdf": "rdf",
  "./sparql": "sparql",
};

const OUT_DIR = "dist";

// Fields of the root package.json that the published package keeps
const PUBLISHED_FIELDS = [
  "name",
  "description",
  "keywords",
  "homepage",
  "bugs",
  "license",
  "author",
  "repository",
  "type",
  "engines",
  "dependencies",
];

/**
 * Writes the package.json of the published package into the output directory.
 * The version comes from `LDKIT_VERSION`, set from the git tag when publishing.
 */
function writePackageJson() {
  const root = JSON.parse(readFileSync(source("./package.json"), "utf8"));
  const pkg: Record<string, unknown> = {};
  for (const field of PUBLISHED_FIELDS) {
    if (field in root) {
      pkg[field] = root[field];
    }
    if (field === "name") {
      pkg.version = process.env.LDKIT_VERSION || "0.0.0-development";
    }
  }
  pkg.exports = {
    ...Object.fromEntries(
      Object.entries(ENTRY_POINTS).map(([path, name]) => [
        path,
        { types: `./${name}.d.ts`, default: `./${name}.js` },
      ]),
    ),
    "./package.json": "./package.json",
  };
  // Without `./`, which npm would strip when publishing, with a warning
  pkg.bin = { ldkit: "cli.js" };
  writeFileSync(
    source(`./${OUT_DIR}/package.json`),
    JSON.stringify(pkg, null, 2) + "\n",
  );
}

export default defineConfig({
  resolve: {
    // Tests import the library by its package name, as its users do.
    alias: Object.entries(ENTRY_POINTS).map(([path, name]) => ({
      find: new RegExp(`^${path.replace(".", "ldkit")}$`),
      replacement: source(`./${name}.ts`),
    })),
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
  // Library build (tsdown). The output directory is the published package,
  // with its own package.json, see `writePackageJson`.
  pack: {
    entry: {
      ...Object.fromEntries(
        Object.values(ENTRY_POINTS).map((name) => [name, `./${name}.ts`]),
      ),
      cli: "./cli.ts",
    },
    outDir: OUT_DIR,
    format: "esm",
    platform: "node",
    // `.js`/`.d.ts` rather than `.mjs`/`.d.mts`, the package is ESM only
    fixedExtension: false,
    dts: true,
    copy: ["README.md", "LICENSE"],
    hooks: { "build:done": writePackageJson },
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
