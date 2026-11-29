# DBpedia performance suite

This test suite include a set of tests that query data from DBpedia SPARQL
endpoint. There are three scenarios, ranging from the most simple one to the
most complex.

Please be aware that the test scenarios may timeout unexpectedly because of rate
limiting of the public endpoint.

Node.js 24 or later is required to run the test scenarios. They run the LDkit
sources from this repository.

## 1) Install the dependencies

In the repository root:

```
npm install
```

## 2) Run test scenarios

In this directory:

```
npm run scenario1
```

```
npm run scenario2
```

```
npm run scenario3
```
