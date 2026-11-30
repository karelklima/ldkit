import { type Options } from "../options.ts";
import {
  type ExpandedProperty,
  type ExpandedSchema,
  getSchemaProperties,
  type SearchSchema,
} from "../schema/mod.ts";
import {
  CONSTRUCT,
  DELETE,
  INSERT,
  SELECT,
  sparql as $,
  type SparqlValue,
  WITH,
} from "../sparql/mod.ts";
import { DataFactory, DefaultGraph, type IRI, type RDF } from "../rdf.ts";
import { ldkit } from "../../namespaces/ldkit.ts";
import { rdf } from "../../namespaces/rdf.ts";

import { encode } from "../encoder.ts";

import { type Entity } from "./types.ts";
import { UpdateHelper } from "./update_helper.ts";
import { SearchHelper } from "./search_helper.ts";

// Bit flags for `getShape`, an object rather than an enum so that Node can
// run the sources with type stripping
const Flags = {
  None: 0,
  ExcludeOptional: 1 << 0,
  UnwrapOptional: 1 << 1,
  IncludeTypes: 1 << 2,
  IgnoreInverse: 1 << 3,
} as const;

export class QueryBuilder {
  private readonly schema: ExpandedSchema;
  private readonly options: Options;
  private readonly df: RDF.DataFactory;

  constructor(schema: ExpandedSchema, options: Options) {
    this.schema = schema;
    this.options = options;
    this.df = new DataFactory();
  }

  private getResourceSignature() {
    return this.df.quad(
      this.df.variable!("iri"),
      this.df.namedNode(rdf.type),
      this.df.namedNode(ldkit.Resource),
    );
  }

  private entitiesToQuads(entities: Entity[]) {
    const quadArrays = entities.map((entity) =>
      encode(entity, this.schema, this.options),
    );
    return ([] as RDF.Quad[]).concat(...quadArrays);
  }

  private inDefaultGraph(...parts: SparqlValue[]): SparqlValue {
    const { defaultGraph } = this.options;
    if (defaultGraph === undefined) {
      return parts;
    }
    return $`GRAPH ${this.df.namedNode(defaultGraph)} {\n${parts}\n}`;
  }

  private inDefaultGraphQuads(quads: RDF.Quad[]): RDF.Quad[] {
    const { defaultGraph } = this.options;
    if (defaultGraph === undefined) {
      return quads;
    }
    const graphNode = this.df.namedNode(defaultGraph);
    return quads.map((quad) =>
      quad.graph.equals(DefaultGraph.INSTANCE)
        ? this.df.quad(quad.subject, quad.predicate, quad.object, graphNode)
        : quad,
    );
  }

  private getShape(flags: number, searchSchema?: SearchSchema) {
    const includeOptional = (flags & Flags.ExcludeOptional) === 0;
    const wrapOptional = (flags & Flags.UnwrapOptional) === 0;
    const omitRootTypes = (flags & Flags.IncludeTypes) === 0;
    const ignoreInverse = (flags & Flags.IgnoreInverse) === Flags.IgnoreInverse;

    const mainVar = "iri";
    const conditions: SparqlValue[] = [];

    const populateSearchConditions = (
      property: ExpandedProperty,
      varName: string,
      search?: SearchSchema,
      optional = false,
    ) => {
      if (search === undefined) {
        return;
      }
      const helper = new SearchHelper(property, varName, search, optional);
      helper.process();
      conditions.push(helper.sparqlValues);
    };

    const populateConditionsRecursive = (
      s: ExpandedSchema,
      varPrefix: string,
      search?: SearchSchema,
    ) => {
      const rdfType = s["@type"];
      const properties = getSchemaProperties(s);

      if (varPrefix !== "iri" || !omitRootTypes) {
        rdfType.forEach((type) => {
          conditions.push(
            this.df.quad(
              this.df.variable!(varPrefix),
              this.df.namedNode(rdf.type),
              this.df.namedNode(type),
            ),
          );
        });
      }

      // Optional properties that are only fetched, not searched, each get a
      // branch of their own in a UNION. As consecutive OPTIONALs they multiply
      // against each other: the number of solutions is then the product of the
      // number of values of each property, rather than their sum (issue #175).
      const isUnionBranch = (prop: string) =>
        wrapOptional &&
        properties[prop]["@optional"] === true &&
        search?.[prop] === undefined;

      // The branches go last, so that no other pattern ends up between them.
      const props = Object.keys(properties);
      const unionBranches = props.filter(isUnionBranch);
      [
        ...props.filter((prop) => !isUnionBranch(prop)),
        ...unionBranches,
      ].forEach((prop) => {
        const index = props.indexOf(prop);
        const property = properties[prop];
        const isOptional = property["@optional"];
        const propertySchema = search?.[prop] as SearchSchema | undefined;
        if (!includeOptional && isOptional && propertySchema === undefined) {
          return;
        }
        const unionBranch = isUnionBranch(prop);
        const wrapped = wrapOptional && isOptional && !unionBranch;
        if (wrapped) {
          conditions.push($`\nOPTIONAL {`);
        }
        if (unionBranch) {
          // The OPTIONAL around the UNION keeps the solution for an entity that
          // has none of the optional properties. An empty branch would do that
          // too, but adds a solution for every entity that does have them.
          conditions.push(
            prop === unionBranches[0] ? $`\nOPTIONAL {\n{` : $`\nUNION {`,
          );
        }
        const isInverse = property["@inverse"];
        if (ignoreInverse || !isInverse) {
          conditions.push(
            this.df.quad(
              this.df.variable!(varPrefix),
              this.df.namedNode(property["@id"]),
              this.df.variable!(`${varPrefix}_${index}`),
            ),
          );
          // A required property is filtered here, at the top level. An optional
          // property is filtered AFTER the OPTIONAL block closes (see below) —
          // a FILTER inside OPTIONAL only unbinds the value, it never removes
          // the row, so the filter would be silently ignored (issue #170).
          if (!wrapped) {
            populateSearchConditions(
              property,
              `${varPrefix}_${index}`,
              propertySchema,
            );
          }
        } else {
          conditions.push(
            this.df.quad(
              this.df.variable!(`${varPrefix}_${index}`),
              this.df.namedNode(property["@id"]),
              this.df.variable!(varPrefix),
            ),
          );
        }
        if (typeof property["@schema"] === "object") {
          populateConditionsRecursive(
            property["@schema"] as ExpandedSchema,
            `${varPrefix}_${index}`,
            propertySchema,
          );
        }
        if (unionBranch) {
          conditions.push(
            prop === unionBranches.at(-1) ? $`\n}\n}\n` : $`\n}\n`,
          );
        }
        if (wrapped) {
          conditions.push($`\n}\n`);
          // Emit the search FILTER for an optional property outside the
          // OPTIONAL block so it constrains the result set. SearchHelper
          // guards unbound values for negative operators ($not, $notIn).
          if (ignoreInverse || !isInverse) {
            populateSearchConditions(
              property,
              `${varPrefix}_${index}`,
              propertySchema,
              true,
            );
          }
        }
      });
    };

    populateConditionsRecursive(this.schema, mainVar, searchSchema);
    return conditions;
  }

  countQuery(where: SearchSchema, max?: number) {
    const patterns = this.getSelectionPatterns(where);
    const innerQuery =
      max === undefined
        ? patterns
        : SELECT.DISTINCT`?iri`.WHERE`${patterns}`.LIMIT(max);
    return SELECT`(COUNT(DISTINCT ?iri) as ?count)`.WHERE`${this.inDefaultGraph(
      innerQuery,
    )}`.build();
  }

  private getSelectionPatterns(where: SearchSchema) {
    const patterns: SparqlValue[] = [];
    if (where.$id !== undefined) {
      const iris = Array.isArray(where.$id) ? where.$id : [where.$id];
      patterns.push($`VALUES ?iri {\n${iris.map(this.df.namedNode)}\n}`);
    }
    patterns.push(
      this.getShape(Flags.ExcludeOptional | Flags.IncludeTypes, where),
    );
    return patterns;
  }

  getQuery(
    where: string | RDF.Quad[] | undefined,
    limit: number,
    offset: number,
  ) {
    const selectSubQuery = SELECT.DISTINCT`
      ${this.df.variable!("iri")}
    `.WHERE`
      ${this.getShape(Flags.ExcludeOptional | Flags.IncludeTypes)}
      ${where}
    `
      .LIMIT(limit)
      .OFFSET(offset)
      .build();

    const query = CONSTRUCT`
      ${this.getResourceSignature()}
      ${this.getShape(Flags.UnwrapOptional | Flags.IgnoreInverse)}
    `.WHERE`
      ${this.inDefaultGraph(
        $`{\n${selectSubQuery}\n}`,
        this.getShape(Flags.None),
      )}
    `.build();

    return query;
  }

  /**
   * The search criteria select which entities match, in a subquery; the
   * matching entities are then returned with all their values, so that they
   * are the same as when queried by their IRIs.
   */
  getSearchQuery(where: SearchSchema, limit: number, offset: number) {
    const hasCriteria = Object.keys(where).some(
      (key) => key !== "$id" && where[key] !== undefined,
    );
    if (where.$id !== undefined && !hasCriteria) {
      const ids = Array.isArray(where.$id) ? where.$id : [where.$id];
      return this.getByIrisQuery(ids);
    }

    const select = SELECT.DISTINCT`
      ${this.df.variable!("iri")}
    `.WHERE`
      ${this.getSelectionPatterns(where)}
    `;
    // Entities requested by their IRIs are not paginated
    const selectSubQuery =
      where.$id === undefined
        ? select.LIMIT(limit).OFFSET(offset).build()
        : select.build();

    const query = CONSTRUCT`
      ${this.getResourceSignature()}
      ${this.getShape(Flags.UnwrapOptional | Flags.IgnoreInverse)}
    `.WHERE`
      ${this.inDefaultGraph(
        $`{\n${selectSubQuery}\n}`,
        this.getShape(Flags.None),
      )}
    `.build();

    return query;
  }

  getByIrisQuery(iris: IRI[]) {
    const query = CONSTRUCT`
      ${this.getResourceSignature()}
      ${this.getShape(Flags.UnwrapOptional | Flags.IgnoreInverse)}
    `.WHERE`
      ${this.inDefaultGraph(
        $`VALUES ?iri {\n${iris.map(this.df.namedNode)}\n}`,
        this.getShape(Flags.IncludeTypes),
      )}
    `.build();

    return query;
  }

  insertQuery(entities: Entity[]) {
    const quads = this.entitiesToQuads(entities);
    return this.insertDataQuery(quads);
  }

  insertDataQuery(quads: RDF.Quad[]) {
    return INSERT.DATA`${this.inDefaultGraphQuads(quads)}`.build();
  }

  private deleteBuilder() {
    const { defaultGraph } = this.options;
    if (defaultGraph === undefined) {
      return DELETE;
    }
    const withGraph = WITH(this.df.namedNode(defaultGraph));
    return (strings: TemplateStringsArray, ...values: SparqlValue[]) =>
      withGraph.DELETE(strings, ...values);
  }

  deleteQuery = (iris: IRI[]) => {
    return this.deleteBuilder()`
      ?s ?p ?o
    `.WHERE`
      ?s ?p ?o .
      VALUES ?s { ${iris.map(this.df.namedNode)} }
    `.build();
  };

  deleteDataQuery(quads: RDF.Quad[]) {
    return DELETE.DATA`${this.inDefaultGraphQuads(quads)}`.build();
  }

  updateQuery(entities: Entity[]) {
    const helper = new UpdateHelper(this.schema, this.options);

    for (const entity of entities) {
      helper.process(entity);
    }

    return this.deleteBuilder()`${helper.deleteQuads}`
      .INSERT`${helper.insertQuads}`.WHERE`${helper.whereQuads}`.build();
  }
}
