import assert from "node:assert/strict";
import test from "node:test";

import { countFiles, formatSummary, parseLimits, readLimit } from "./lib.ts";
import { parseIssueFromBranch } from "./pr-size.ts";

await test("parseIssueFromBranch reads the issue number", () => {
  assert.equal(parseIssueFromBranch("feat/88-add-scripts"), 88);
});

await test("parseIssueFromBranch rejects a branch without an issue", () => {
  assert.throws(() => parseIssueFromBranch("main"), /Branch name/);
});

await test("countFiles counts NUL-separated paths", () => {
  assert.equal(countFiles("a.ts\0b.ts\0"), 2);
  assert.equal(countFiles(""), 0);
});

await test("formatSummary matches the CI wording", () => {
  assert.equal(
    formatSummary(24, 30, "3"),
    "24/30 (3 story points) changed files (including docs, generated files, and lockfiles).",
  );
});

await test("parseLimits reads the size map", () => {
  assert.deepEqual(parseLimits({ "1": 10, "3": 30 }), { "1": 10, "3": 30 });
});

await test("readLimit returns the limit for the estimate", () => {
  assert.equal(readLimit({ "1": 10, "3": 30 }, "3"), 30);
});

await test("readLimit rejects an unsupported estimate", () => {
  assert.throws(() => readLimit({ "1": 10 }, "4"), /Story points/);
});
