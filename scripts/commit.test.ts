import assert from "node:assert/strict";
import test from "node:test";

import { validateMessage } from "./check-commit.ts";
import { parseArgs } from "./commit.ts";

await test("parseArgs reads a message", () => {
  assert.deepEqual(parseArgs(["--", "feat: add thing"]), { message: "feat: add thing" });
});

await test("parseArgs rejects an empty message", () => {
  assert.throws(() => parseArgs([]), /Provide a message/);
});

await test("validateMessage accepts a conventional commit", () => {
  assert.doesNotThrow(() => validateMessage("feat: add thing"));
});

await test("validateMessage rejects a non-conventional message", () => {
  assert.throws(() => validateMessage("add thing"));
});
