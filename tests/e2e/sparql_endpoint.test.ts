import {
  afterAll,
  assert,
  assertEquals,
  beforeAll,
  test,
} from "../test_deps.ts";
import { logQuery } from "../test_utils.ts";
import {
  type SparqlEndpoint,
  startSparqlEndpoint,
} from "../sparql_endpoint.ts";

import { createLens, createNamespace, type Lens } from "ldkit";
import { rdfs, xsd } from "ldkit/namespaces";

// Queries a SPARQL endpoint over HTTP with the built-in query engine; the
// endpoint is a local Oxigraph store with a few actors.

const dbo = createNamespace({
  iri: "http://dbpedia.org/ontology/",
  prefix: "dbo:",
  terms: ["Person", "abstract", "thumbnail", "birthDate", "birthName"],
} as const);

const ActorSchema = {
  "@type": dbo.Person,
  name: rdfs.label,
  abstract: dbo.abstract,
  thumbnail: dbo.thumbnail,
  birthDate: {
    "@id": dbo.birthDate,
    "@type": xsd.date,
  },
  birthName: dbo.birthName,
} as const;

const resource = (name: string) => `http://dbpedia.org/resource/${name}`;

// [resource, name, birth name, birth date]
const actors = [
  ["Brad_Pitt", "Brad Pitt", "William Bradley Pitt", "1963-12-18"],
  ["Karl_Urban", "Karl Urban", "Karl-Heinz Urban", "1972-06-07"],
  ["Margot_Robbie", "Margot Robbie", "Margot Elise Robbie", "1990-07-02"],
  ["Gal_Gadot", "Gal Gadot", "Gal Gadot", "1985-04-30"],
  ["Tom_Hanks", "Tom Hanks", "Thomas Jeffrey Hanks", "1956-07-09"],
  ["Meryl_Streep", "Meryl Streep", "Mary Louise Streep", "1949-06-22"],
  ["Keanu_Reeves", "Keanu Reeves", "Keanu Charles Reeves", "1964-09-02"],
  [
    "Cate_Blanchett",
    "Cate Blanchett",
    "Catherine Elise Blanchett",
    "1969-05-14",
  ],
];

// Every actor also has a German label, which the `language` option skips
const data = actors
  .map(
    ([id, name, birthName, birthDate]) => `
<${resource(id)}> a <${dbo.Person}> ;
  <${rdfs.label}> "${name}"@en, "${name} (de)"@de ;
  <${dbo.abstract}> "${name} is an actor."@en ;
  <${dbo.thumbnail}> <http://commons.wikimedia.org/wiki/Special:FilePath/${id}.jpg> ;
  <${dbo.birthDate}> "${birthDate}"^^<${xsd.date}> ;
  <${dbo.birthName}> "${birthName}"@en .`,
  )
  .join("\n");

const favouriteActors = [
  "Brad_Pitt",
  "Karl_Urban",
  "Margot_Robbie",
  "Gal_Gadot",
].map(resource);

let endpoint: SparqlEndpoint;
let Actors: Lens<typeof ActorSchema>;

beforeAll(async () => {
  endpoint = await startSparqlEndpoint(data);
  Actors = createLens(ActorSchema, {
    source: endpoint.url,
    language: "en",
    logQuery,
  });
});

afterAll(() => endpoint.close());

test("E2E / SPARQL endpoint / Query single remote entity", async () => {
  const actor = await Actors.findByIri(favouriteActors[0]);
  assert(actor);
  assertEquals(actor.$id, resource("Brad_Pitt"));
  assertEquals(actor.name, "Brad Pitt");
  assertEquals(actor.birthName, "William Bradley Pitt");
  assertEquals(actor.birthDate, new Date("1963-12-18"));
  assertEquals(
    actor.thumbnail,
    "http://commons.wikimedia.org/wiki/Special:FilePath/Brad_Pitt.jpg",
  );
});

test("E2E / SPARQL endpoint / Query multiple specific remote entities", async () => {
  const actors = await Actors.findByIris(favouriteActors);
  assertEquals(
    actors.map((actor) => actor.$id).sort(),
    [...favouriteActors].sort(),
  );
});

test("E2E / SPARQL endpoint / Query multiple random remote entities", async () => {
  const actors = await Actors.find({ take: 7 });
  assertEquals(actors.length, 7);
});

test("E2E / SPARQL endpoint / Query count", async () => {
  const count = await Actors.count({ max: 100 });
  assertEquals(count, actors.length);
});

test("E2E / SPARQL endpoint / Insert and delete remote entity", async () => {
  const id = resource("Zoe_Saldana");
  await Actors.insert({
    $id: id,
    name: "Zoe Saldana",
    abstract: "Zoe Saldana is an actor.",
    thumbnail:
      "http://commons.wikimedia.org/wiki/Special:FilePath/Zoe_Saldana.jpg",
    birthDate: new Date("1978-06-19"),
    birthName: "Zoe Yadira Saldana Nazario",
  });
  const inserted = await Actors.findByIri(id);
  assertEquals(inserted?.name, "Zoe Saldana");

  await Actors.delete(id);
  assertEquals(await Actors.findByIri(id), null);
});
