import assert from "node:assert/strict";
import test from "node:test";

import { branchName, parseArgs, slugify } from "./branch-name.ts";

await test("slugify lowercases and hyphenates the title", () => {
  assert.equal(slugify("Add scripts for common actions"), "add-scripts-for-common-actions");
});

await test("slugify truncates at a word boundary", () => {
  assert.equal(
    slugify("Add scripts for common actions to reduce token usage"),
    "add-scripts-for-common-actions-to-reduce-token",
  );
});

await test("slugify falls back when the title has no letters or digits", () => {
  assert.equal(slugify("!!!"), "issue");
});

await test("branchName combines type, issue, and slug", () => {
  assert.equal(branchName("feat", 88, "Add scripts"), "feat/88-add-scripts");
});

await test("parseArgs defaults to creating the branch", () => {
  assert.deepEqual(parseArgs(["feat", "88"]), {
    type: "feat",
    issue: 88,
    create: true,
  });
});

await test("parseArgs accepts --no-create", () => {
  assert.deepEqual(parseArgs(["feat", "88", "--no-create"]), {
    type: "feat",
    issue: 88,
    create: false,
  });
});

await test("parseArgs rejects an unknown type", () => {
  assert.throws(() => parseArgs(["nope", "88"]), /Use a branch type/);
});

await test("parseArgs rejects an unknown flag", () => {
  assert.throws(() => parseArgs(["feat", "88", "--no-creat"]), /Unknown argument/);
});

await test("parseArgs rejects a zero issue number", () => {
  assert.throws(() => parseArgs(["feat", "0"]), /positive issue number/);
});

await test("parseArgs rejects a leading-zero issue number", () => {
  assert.throws(() => parseArgs(["feat", "08"]), /positive issue number/);
});

await test("parseArgs rejects a non-numeric issue number", () => {
  assert.throws(() => parseArgs(["feat", "abc"]), /positive issue number/);
});

await test("parseArgs strips a leading --", () => {
  assert.deepEqual(parseArgs(["--", "feat", "88"]), {
    type: "feat",
    issue: 88,
    create: true,
  });
});
