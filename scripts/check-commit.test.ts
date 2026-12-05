import assert from "node:assert/strict";
import test from "node:test";

import { parseArgs } from "./check-commit.ts";

await test("parseArgs reads a message", () => {
  assert.deepEqual(parseArgs(["--", "feat: add thing"]), {
    kind: "message",
    message: "feat: add thing",
  });
});

await test("parseArgs reads --last", () => {
  assert.deepEqual(parseArgs(["--last"]), { kind: "last" });
});

await test("parseArgs rejects an empty message", () => {
  assert.throws(() => parseArgs([]), /Provide a message/);
});

await test("parseArgs rejects a message with --last", () => {
  assert.throws(() => parseArgs(["--last", "feat: add thing"]), /either a message or --last/);
});
