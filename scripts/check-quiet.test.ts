import assert from "node:assert/strict";
import test from "node:test";

import { lastLines } from "./lib.ts";
import { parseArgs, stepsFromPackage } from "./check-quiet.ts";

await test("parseArgs defaults to all steps", () => {
  assert.deepEqual(parseArgs([]), { only: [], all: false });
});

await test("parseArgs reads --only and --all", () => {
  assert.deepEqual(parseArgs(["--only", "typecheck", "--all"]), {
    only: ["typecheck"],
    all: true,
  });
});

await test("parseArgs reads repeated --only flags", () => {
  assert.deepEqual(parseArgs(["--only", "format:check", "--only", "typecheck"]), {
    only: ["format:check", "typecheck"],
    all: false,
  });
});

await test("parseArgs reads comma-separated --only steps", () => {
  assert.deepEqual(parseArgs(["--only", "format:check, lint"]), {
    only: ["format:check", "lint"],
    all: false,
  });
});

await test("parseArgs rejects an empty --only list", () => {
  assert.throws(() => parseArgs(["--only", ","]), /--only needs one of/);
});

await test("parseArgs rejects an unknown step", () => {
  assert.throws(() => parseArgs(["--only", "nope"]), /Unknown step/);
});

await test("lastLines keeps the tail", () => {
  assert.equal(lastLines("a\nb\nc", 2), "b\nc");
});

await test("check steps have no nested && and unique names", () => {
  const steps = stepsFromPackage();
  for (const step of steps) {
    assert.doesNotMatch(step.command, /&&/);
  }
  const names = steps.map((step) => step.name);
  assert.equal(new Set(names).size, names.length);
});
