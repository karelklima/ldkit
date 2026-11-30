import { assertEquals, test } from "../test_deps.ts";

import { initStore, ttl, x } from "../test_utils.ts";

import { createLens } from "ldkit";
import { xsd } from "ldkit/namespaces";

const Director = {
  name: x.name,
  birthDate: {
    "@id": x.birthDate,
    "@type": xsd.date,
  },
  movies: {
    "@id": x.movie,
    "@array": true,
  },
} as const;

const defaultStoreContent = ttl(`
  x:QuentinTarantino
    x:name "Quentin Tarantino" ;
    x:birthDate "1963-03-27"^^xsd:date ;
    x:movie "Pulp Fiction", "Reservoir Dogs" .
  x:StanleyKubrick
    x:name "Stanley Kubrick" ;
    x:birthDate "1928-07-26"^^xsd:date ;
    x:movie "The Shining", "A Clockwork Orange" .
  x:StevenSpielberg
    x:name "Steven Spielberg" ;
    x:birthDate "1946-12-18"^^xsd:date ;
    x:movie "Jurassic Park", "Jaws", "Schindler's List" .
  `);

const init = () => {
  const { store, options, assertStore, empty } = initStore();
  store.addQuads(defaultStoreContent);
  const Directors = createLens(Director, options);
  return { Directors, assertStore, empty, store, options };
};

test("E2E / Search / $equals", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: { name: "Quentin Tarantino" },
  });

  const resultsFull = await Directors.find({
    where: {
      name: {
        $equals: "Quentin Tarantino",
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Quentin Tarantino");
  assertEquals(resultsFull.length, 1);
  assertEquals(results[0], resultsFull[0]);
});

test("E2E / Search / $not", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $not: "Quentin Tarantino",
      },
    },
  });

  assertEquals(results.length, 2);
  assertEquals(results[0].name, "Stanley Kubrick");
  assertEquals(results[1].name, "Steven Spielberg");
});

test("E2E / Search / $contains", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $contains: "Quentin",
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Quentin Tarantino");
});

test("E2E / Search / $strStarts", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $strStarts: "Quentin",
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Quentin Tarantino");
});

test("E2E / Search / $strEnds", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $strEnds: "Tarantino",
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Quentin Tarantino");
});

test("E2E / Search / $gt $lt", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      birthDate: {
        $gt: new Date("1928-07-26"),
        $lt: new Date("1963-03-27"),
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Steven Spielberg");
});

test("E2E / Search / $gte $lte", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      birthDate: {
        $gte: new Date("1928-07-26"),
        $lte: new Date("1963-03-27"),
      },
    },
  });

  assertEquals(results.length, 3);
});

test("E2E / Search / $regex", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $regex: "^Q(.*)o$",
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Quentin Tarantino");
});

test("E2E / Search / $langMatches", async () => {
  const { Directors, store, empty, options } = init();

  await empty();

  const localizedStoreContent = ttl(`
  x:QuentinTarantino
    x:name "Quentin Tarantino"@en, "クエンティン・タランティーノ"@jp, "昆汀·塔伦蒂诺"@zh ;
    x:birthDate "1963-03-27"^^xsd:date ;
    x:movie "Pulp Fiction", "Reservoir Dogs" .
  x:StanleyKubrick
    x:name "Stanley Kubrick"@en, "スタンリー・キューブリック"@jp, "斯坦利·库布里克"@zh ;
    x:birthDate "1928-07-26"^^xsd:date ;
    x:movie "The Shining", "A Clockwork Orange" .
  x:StevenSpielberg
    x:name "Steven Spielberg"@en, "史蒂文·斯皮尔伯格"@zh ;
    x:birthDate "1946-12-18"^^xsd:date ;
    x:movie "Jurassic Park", "Jaws", "Schindler's List" .
  `);

  store.addQuads(localizedStoreContent);

  const results = await Directors.find({
    where: {
      name: {
        $langMatches: "jp",
      },
    },
  });

  // Steven Spielberg has no name in Japanese
  assertEquals(results.length, 2);
  assertEquals(results[0].$id, x.QuentinTarantino);
  assertEquals(results[1].$id, x.StanleyKubrick);

  // The search selects the entities; the `language` option selects the
  // language of their values
  const JapaneseDirectors = createLens(Director, {
    ...options,
    language: "jp",
  });
  const japaneseResults = await JapaneseDirectors.find({
    where: {
      name: {
        $langMatches: "jp",
      },
    },
  });

  assertEquals(japaneseResults.length, 2);
  assertEquals(japaneseResults[0].name, "クエンティン・タランティーノ");
  assertEquals(japaneseResults[1].name, "スタンリー・キューブリック");
});

test("E2E / Search / $filter", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $filter: "strlen(?value) = 17",
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Quentin Tarantino");
});

test("E2E / Search / $in", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $in: ["Quentin Tarantino", "Steven Spielberg"],
      },
    },
  });

  assertEquals(results.length, 2);
  assertEquals(results[0].name, "Quentin Tarantino");
  assertEquals(results[1].name, "Steven Spielberg");
});

test("E2E / Search / $notIn", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      name: {
        $notIn: ["Quentin Tarantino", "Steven Spielberg"],
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Stanley Kubrick");
});

test("E2E / Search / $id", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      $id: x.StevenSpielberg,
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Steven Spielberg");
});

test("E2E / Search / $id and property", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      $id: [x.StanleyKubrick],
      movies: {
        $in: ["The Shining", "Jaws", "Pulp Fiction"],
      },
    },
  });

  // The search selects the entity, which has all its movies
  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Stanley Kubrick");
  assertEquals([...results[0].movies].sort(), [
    "A Clockwork Orange",
    "The Shining",
  ]);
});

test("E2E / Search / Array property returns all values", async () => {
  const { Directors } = init();

  const results = await Directors.find({
    where: {
      movies: {
        $in: ["Jaws"],
      },
    },
  });

  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Steven Spielberg");
  assertEquals([...results[0].movies].sort(), [
    "Jaws",
    "Jurassic Park",
    "Schindler's List",
  ]);
});

// Regression tests for issue #170: a search filter on an @optional property
// must actually constrain the result set. Previously the filter was emitted
// inside the OPTIONAL block, so it was silently ignored and every resource was
// returned. Steven Spielberg has no nickname, which exercises unbound values.
const NicknamedDirector = {
  name: x.name,
  nickname: {
    "@id": x.nickname,
    "@optional": true,
  },
} as const;

const nicknameStoreContent = ttl(`
  x:QuentinTarantino x:name "Quentin Tarantino" ; x:nickname "QT" .
  x:StanleyKubrick x:name "Stanley Kubrick" ; x:nickname "SK" .
  x:StevenSpielberg x:name "Steven Spielberg" .
  `);

const initNickname = () => {
  const { store, options } = initStore();
  store.addQuads(nicknameStoreContent);
  return { Directors: createLens(NicknamedDirector, options) };
};

test("E2E / Search / $equals on @optional property", async () => {
  const { Directors } = initNickname();

  const results = await Directors.find({
    where: { nickname: "QT" },
  });

  // Only Quentin matches; the filter is not ignored (would be 3 with the bug).
  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Quentin Tarantino");
});

test("E2E / Search / $equals on @optional property excludes unbound", async () => {
  const { Directors } = initNickname();

  // No resource has this nickname; Steven (no nickname) must not leak through.
  const results = await Directors.find({
    where: { nickname: "unknown" },
  });

  assertEquals(results.length, 0);
});

test("E2E / Search / $not on @optional property keeps unbound", async () => {
  const { Directors } = initNickname();

  const results = await Directors.find({
    where: { nickname: { $not: "QT" } },
  });

  // Stanley (nickname "SK") and Steven (no nickname) — a negative filter keeps
  // resources without the value. Sorted by IRI: Stanley before Steven.
  assertEquals(results.length, 2);
  assertEquals(results[0].name, "Stanley Kubrick");
  assertEquals(results[1].name, "Steven Spielberg");
});

test("E2E / Search / $notIn on @optional property keeps unbound", async () => {
  const { Directors } = initNickname();

  const results = await Directors.find({
    where: { nickname: { $notIn: ["QT", "SK"] } },
  });

  // Only Steven, whose nickname is absent, survives excluding QT and SK.
  assertEquals(results.length, 1);
  assertEquals(results[0].name, "Steven Spielberg");
});
