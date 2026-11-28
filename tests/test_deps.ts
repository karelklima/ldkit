// Assertions with the same signatures as the Deno standard library ones that
// the tests were written with, implemented on top of `node:assert`.
import nodeAssert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

/** Deep equality, checking prototypes and own properties. */
export const equal = (actual: unknown, expected: unknown): boolean =>
  isDeepStrictEqual(actual, expected);

export function assert(expr: unknown, msg?: string): asserts expr {
  nodeAssert.ok(expr, msg);
}

export function assertEquals<T>(
  actual: T,
  expected: T,
  msg?: string,
): void {
  nodeAssert.deepStrictEqual(actual, expected, msg);
}

export function assertStrictEquals<T>(
  actual: unknown,
  expected: T,
  msg?: string,
): asserts actual is T {
  nodeAssert.strictEqual(actual, expected, msg);
}

type ErrorClass = abstract new (...args: never[]) => Error;

// Arguments of the `(fn, msg)` and `(fn, ErrorClass, msgIncludes, msg)`
// overloads of `assertThrows` and `assertRejects`
type ErrorArgs =
  | [msg?: string]
  | [ErrorClass: ErrorClass, msgIncludes?: string, msg?: string];

const parseErrorArgs = (args: ErrorArgs) =>
  typeof args[0] === "string" || args[0] === undefined
    ? { msg: args[0] as string | undefined }
    : {
      ErrorClass: args[0],
      msgIncludes: args[1] as string | undefined,
      msg: args[2],
    };

const checkError = (
  error: unknown,
  ErrorClass?: ErrorClass,
  msgIncludes?: string,
) => {
  if (ErrorClass) {
    nodeAssert.ok(
      error instanceof ErrorClass,
      `Expected error to be instance of "${ErrorClass.name}"`,
    );
  }
  if (msgIncludes !== undefined) {
    const message = error instanceof Error ? error.message : String(error);
    nodeAssert.ok(
      message.includes(msgIncludes),
      `Expected error message to include "${msgIncludes}", got "${message}"`,
    );
  }
};

export function assertThrows(
  fn: () => unknown,
  ...args: ErrorArgs
): unknown {
  const { ErrorClass, msgIncludes, msg } = parseErrorArgs(args);
  try {
    fn();
  } catch (error) {
    checkError(error, ErrorClass, msgIncludes);
    return error;
  }
  nodeAssert.fail(msg ?? "Expected function to throw.");
}

export async function assertRejects(
  fn: () => PromiseLike<unknown>,
  ...args: ErrorArgs
): Promise<unknown> {
  const { ErrorClass, msgIncludes, msg } = parseErrorArgs(args);
  try {
    await fn();
  } catch (error) {
    checkError(error, ErrorClass, msgIncludes);
    return error;
  }
  nodeAssert.fail(msg ?? "Expected promise to reject.");
}

export { assert as assertTypeSafe, type Equals } from "tsafe";

export { QueryEngine as Comunica } from "@comunica/query-sparql-rdfjs-lite";
