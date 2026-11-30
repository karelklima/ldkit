# Filtering

LDkit comes with powerful search and filtering capabilities, enabling users to
narrow data results and explore large datasets. The feature integrates
seamlessly with the existing [Lens](../components/lens) `find` method, allowing
for controlled data retrieval.

LDkit allows various search and filtering operations like `$equals`, `$not`,
`$contains`, `$strStarts`, `$strEnds`, `$gt`, `$lt`, `$gte`, `$lte`, `$regex`,
`$langMatches`, `$in`, `$notIn`, `$filter`, and `$id`. Each is illustrated below
with examples.

The search criteria select which entities match, not which of their values are
fetched. The matching entities are returned the same as when they are queried by
their IRIs: an array property contains all its elements, not only those that
match, and a property is fetched in all its languages, while the schema and the
`language` option determine which value is returned (see
[Selecting the language of values](#selecting-the-language-of-values)).

### Simple example

```ts
import { createLens } from "ldkit";
import { schema, xsd } from "ldkit/namespaces";

// Create a schema
const PersonSchema = {
  "@type": schema.Person,
  name: schema.name,
  birthDate: {
    "@id": schema.birthDate,
    "@type": xsd.date,
  },
} as const;

// Create a lens instance
const Persons = createLens(PersonSchema);

await Persons.find({
  where: {
    name: "Ada Lovelace",
  },
}); // Returns list of all persons named "Ada Lovelace"
```

### Comparison operators

```typescript
await Persons.find({
  where: {
    name: {
      $equals: "Ada Lovelace", // FILTER (?value = "Ada Lovelace")
      $not: "Alan Turing", // FILTER (?value != "Alan Turing")
    },
    birthDate: {
      $lt: new Date("01-01-1900"), // FILTER (?value < "01-01-1900"@xsd:date)
      $lte: new Date("01-01-1900"), // FILTER (?value <= "01-01-1900"@xsd:date)
      $gt: new Date("01-01-1900"), // FILTER (?value > "01-01-1900"@xsd:date)
      $gte: new Date("01-01-1900"), // FILTER (?value >= "01-01-1900"@xsd:date)
    },
  },
});
```

### String functions

```typescript
await Persons.find({
  where: {
    name: {
      $contains: "Ada", // FILTER CONTAINS(?value, "Ada")
      $strStarts: "Ada", // FILTER STRSTARTS(?value, "Ada")
      $strEnds: "Lovelace", // FILTER STRENDS(?value, "Lovelace")
      $langMatches: "fr", // FILTER LANGMATCHES(LANG(?value), "fr")
      $regex: "^A(.*)e$", // FILTER REGEX(?value, "^A(.*)e$")
    },
  },
});
```

### Array functions

```typescript
await Persons.find({
  where: {
    name: {
      $in: ["Ada", "Alan"], // FILTER (?value IN ("Ada", "Alan"))
      $notIn: ["Ada", "Alan"], // FILTER (?value NOT IN ("Ada", "Alan"))
    },
  },
});
```

### Custom filtering

On top of the above, it is possible to specify a custom filter function using
the SPARQL filtering syntax. There is a special placeholder `?value` used for
the value of the property to be filtered. This placeholder is replaced by actual
variable name during runtime.

```typescript
await Persons.find({
  where: {
    name: {
      $filter: "STRLEN(?value) > 10", // FILTER (STRLEN(?value) > 10)
    },
  },
});
```

### Restricting the results to specific entities

Search criteria can be combined with `$id` to query for specific entities by
their IRI that also match the criteria. For example, query for an entity only
if it has a name in English.

```typescript
await Persons.find({
  where: {
    $id: "https://example.org/Ada_Lovelace", // the only entity considered
    name: {
      $langMatches: "en", // FILTER LANGMATCHES(LANG(?value), "en")
    },
  },
});
```

### Selecting the language of values

The search criteria do not select which values of an entity are returned. To
get the values of a property in a specific language, set the preferred language
with the `language` option of the lens.

```typescript
const EnglishPersons = createLens(PersonSchema, { language: "en" });

await EnglishPersons.find(); // names in English, where available
```
