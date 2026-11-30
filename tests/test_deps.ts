// Test API used by the tests: Vitest's `test` and `assert`, and assertions
// with the same signatures as the Deno standard library ones that the tests
// were written with, implemented with Vitest.
import { isDeepStrictEqual } from "node:util";
import { assert, expect } from "vite-plus/test";

export { afterAll, assert, beforeAll, test } from "vite-plus/test";

/** Deep equality with the same semantics as `assertEquals`. */
export const equal = (actual: unknown, expected: unknown): boolean =>
  isDeepStrictEqual(actual, expected);

// `toStrictEqual` rather than Chai's `assert.deepStrictEqual`, which does not
// check that objects are instances of the same class.
export function assertEquals<T>(actual: T, expected: T, msg?: string): void {
  expect(actual, msg).toStrictEqual(expected);
}

export function assertStrictEquals<T>(
  actual: unknown,
  expected: T,
  msg?: string,
): asserts actual is T {
  expect(actual, msg).toBe(expected);
}

type ErrorClass = new (...args: never[]) => Error;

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

export function assertThrows(fn: () => unknown, ...args: ErrorArgs): void {
  const { ErrorClass, msgIncludes, msg } = parseErrorArgs(args);
  // Chai checks any error class, but its types only allow ErrorConstructor
  assert.throws(
    fn,
    ErrorClass as ErrorConstructor | undefined,
    msgIncludes,
    msg,
  );
}

// Chai's `assert` has no `rejects`
export async function assertRejects(
  fn: () => PromiseLike<unknown>,
  ...args: ErrorArgs
): Promise<unknown> {
  const { ErrorClass, msgIncludes, msg } = parseErrorArgs(args);
  let error: unknown;
  await expect(async () => {
    try {
      await fn();
    } catch (e) {
      error = e;
      throw e;
    }
  }, msg).rejects.toThrow();
  if (ErrorClass) {
    expect(error, msg).toBeInstanceOf(ErrorClass);
  }
  if (msgIncludes !== undefined) {
    assert.include((error as Error).message, msgIncludes, msg);
  }
  return error;
}

// Type-level assertions
export { assert as assertTypeSafe, type Equals } from "tsafe";

export { QueryEngine as Comunica } from "@comunica/query-sparql-rdfjs-lite";
