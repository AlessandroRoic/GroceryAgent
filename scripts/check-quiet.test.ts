import assert from "node:assert/strict";
import test from "node:test";

import { lastLines, parseArgs } from "./check-quiet.ts";

await test("parseArgs defaults to all steps", () => {
  assert.deepEqual(parseArgs([]), { only: null, all: false });
});

await test("parseArgs reads --only and --all", () => {
  assert.deepEqual(parseArgs(["--only", "typecheck", "--all"]), {
    only: "typecheck",
    all: true,
  });
});

await test("parseArgs rejects an unknown step", () => {
  assert.throws(() => parseArgs(["--only", "nope"]), /Unknown step/);
});

await test("lastLines keeps the tail", () => {
  assert.equal(lastLines("a\nb\nc", 2), "b\nc");
});
