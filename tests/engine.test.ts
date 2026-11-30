import {
  afterAll,
  assertEquals,
  assertRejects,
  beforeAll,
  test,
} from "./test_deps.ts";
import { type SparqlEndpoint, startSparqlEndpoint } from "./sparql_endpoint.ts";

import { type QueryContext, QueryEngine } from "ldkit";
import type { RDF } from "ldkit/rdf";

const engine = new QueryEngine();
let endpoint: SparqlEndpoint;
let context: QueryContext;

beforeAll(async () => {
  endpoint = await startSparqlEndpoint(
    "<https://x/a> <https://x/b> <https://x/c> .",
  );
  context = { sources: [endpoint.url] };
});

afterAll(() => endpoint.close());

test("Engine / Boolean query with TRUE outcome", async () => {
  const response = await engine.queryBoolean("ASK { ?s ?p ?o }", context);
  assertEquals(response, true);
});

test("Engine / Boolean query with FALSE outcome", async () => {
  const response = await engine.queryBoolean(
    "ASK { ?s <https://probablynonexistentnode> ?o }",
    context,
  );
  assertEquals(response, false);
});

test("Engine / Invalid boolean query", async () => {
  await assertRejects(() => {
    return engine.queryBoolean("CONSTRUCT WHERE { ?s ?p ?o } LIMIT 1", context);
  }, "Non-boolean query should fail");
});

test("Engine / Bindings query", async () => {
  const q = `SELECT ?x ?y WHERE { BIND("x" as ?x) BIND("y" as ?y) }`;
  const stream = await engine.queryBindings(q, context);
  const bindings = stream.read();
  assertEquals(bindings?.get("x")?.value, "x");
  assertEquals(bindings?.get("y")?.value, "y");
  assertEquals(bindings?.get("z")?.value, undefined);
  assertEquals(stream.read(), null);
});

test("Engine / Invalid bindings query", async () => {
  await assertRejects(() => {
    return engine.queryBindings("ASK { ?s ?p ?o }", context);
  }, "Non-bindings query should fail");
});

test("Engine / Quads query", async () => {
  const q = `CONSTRUCT { <https://x/x> <https://x/y> <https://x/z>  } WHERE { ?s ?p ?o } LIMIT 1`;
  const stream = await engine.queryQuads(q, context);
  // The quads are parsed as they arrive, so read the stream to its end
  const quads = await new Promise<RDF.Quad[]>((resolve, reject) => {
    const result: RDF.Quad[] = [];
    stream.on("data", (quad: RDF.Quad) => result.push(quad));
    stream.on("end", () => resolve(result));
    stream.on("error", reject);
  });
  assertEquals(quads.length, 1);
  assertEquals(quads[0].subject.value, "https://x/x");
  assertEquals(quads[0].predicate.value, "https://x/y");
  assertEquals(quads[0].object.value, "https://x/z");
});

test("Engine / Update query", async () => {
  await engine.queryVoid(
    "INSERT DATA { <https://x/d> <https://x/e> <https://x/f> }",
    context,
  );
  const response = await engine.queryBoolean(
    "ASK { <https://x/d> <https://x/e> <https://x/f> }",
    context,
  );
  assertEquals(response, true);
});
