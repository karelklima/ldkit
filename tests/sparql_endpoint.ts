// A local SPARQL endpoint for the tests: an Oxigraph store served over HTTP
// with the SPARQL 1.1 Protocol (a query or an update POSTed as the request
// body), on a random port of localhost.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

import { Store } from "oxigraph";

export interface SparqlEndpoint {
  /** URL of the endpoint, to use as a query source. */
  url: string;
  /** The store behind the endpoint. */
  store: Store;
  close(): Promise<void>;
}

/** Media types in an `Accept` header, in order, without parameters. */
const acceptedTypes = (accept = "") =>
  accept
    .split(",")
    .map((type) => type.split(";")[0].trim())
    .filter((type) => type !== "");

/**
 * Serializes the results of `query` in the first media type of the `Accept`
 * header that Oxigraph supports for the query form (results formats for
 * SELECT and ASK, RDF formats for CONSTRUCT and DESCRIBE).
 */
function serialize(store: Store, query: string, accept?: string) {
  for (const type of acceptedTypes(accept)) {
    try {
      return { type, body: store.query(query, { results_format: type }) };
    } catch (error) {
      if (!String(error).includes("Not supported")) {
        throw error;
      }
    }
  }
  return undefined;
}

/** Starts an endpoint with `turtle` data loaded into its store. */
export async function startSparqlEndpoint(
  turtle = "",
): Promise<SparqlEndpoint> {
  const store = new Store();
  if (turtle) {
    store.load(turtle, { format: "text/turtle" });
  }

  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) {
      body += chunk;
    }
    try {
      const contentType = request.headers["content-type"] ?? "";
      if (contentType.startsWith("application/sparql-update")) {
        store.update(body);
        response.writeHead(204).end();
        return;
      }
      const result = serialize(store, body, request.headers.accept);
      if (!result) {
        response.writeHead(406).end();
        return;
      }
      response.writeHead(200, { "content-type": result.type }).end(result.body);
    } catch (error) {
      response.writeHead(400, { "content-type": "text/plain" });
      response.end(String(error));
    }
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}/sparql`,
    store,
    close: () =>
      new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
