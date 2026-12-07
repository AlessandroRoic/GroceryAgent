import assert from "node:assert/strict";
import test from "node:test";

import { parseArgs } from "./resolve-thread.ts";

await test("parseArgs reads a thread id", () => {
  assert.deepEqual(parseArgs(["T1"]), { threadId: "T1" });
});

await test("parseArgs rejects a missing thread id", () => {
  assert.throws(() => parseArgs([]), /one review thread id/);
});

await test("parseArgs rejects extra arguments", () => {
  assert.throws(() => parseArgs(["T1", "T2"]), /one review thread id/);
});
