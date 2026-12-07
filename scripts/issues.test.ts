import assert from "node:assert/strict";
import test from "node:test";

import { formatIssues, parseArgs } from "./issues.ts";

await test("parseArgs defaults to open issues", () => {
  assert.deepEqual(parseArgs([]), { label: null, state: "open", limit: 20 });
});

await test("parseArgs reads --label, --state, and --limit", () => {
  assert.deepEqual(parseArgs(["--label", "bug", "--state", "all", "--limit", "5"]), {
    label: "bug",
    state: "all",
    limit: 5,
  });
});

await test("parseArgs rejects an invalid state", () => {
  assert.throws(() => parseArgs(["--state", "merged"]), /open, closed, or all/);
});

await test("parseArgs rejects an invalid limit", () => {
  assert.throws(() => parseArgs(["--limit", "0"]), /positive number/);
});

await test("formatIssues prints one compact line per issue", () => {
  const output = formatIssues([
    { number: 88, title: "Add scripts", state: "OPEN", labels: ["docs", "enhancement"] },
    { number: 90, title: "Fix drift", state: "OPEN", labels: [] },
  ]);
  assert.match(output, /#88 \[OPEN\] Add scripts \(docs, enhancement\)/);
  assert.match(output, /#90 \[OPEN\] Fix drift/);
});

await test("formatIssues reports an empty list", () => {
  assert.equal(formatIssues([]), "No issues.");
});
