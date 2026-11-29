# LDkit examples

Each example is a standalone Node.js project that uses the published `ldkit`
package from npm. To run one, install its dependencies in its directory and
start one of its scripts:

```
cd basic
npm install
npm run main
```

- `basic`: queries DBpedia (`npm run main`, `npm run inverse`) and an in-memory
  store with Comunica (`npm run arrays`)
- `custom-query`: a custom SPARQL query with the GraphDB Lucene connector
  (`npm run main`)
- `next-movie-database`: a movie database built with Next.js
- `react-bulletin-boards`, `react-dbpedia-actors`, `react-query-todo-app`:
  React applications

The `basic` and `custom-query` examples are TypeScript files that Node.js 24 or
later runs directly.
