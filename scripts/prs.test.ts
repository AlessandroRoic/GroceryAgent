import assert from "node:assert/strict";
import test from "node:test";

import { checkSummary, formatPrs, parseArgs } from "./prs.ts";

await test("parseArgs defaults to open pull requests", () => {
  assert.deepEqual(parseArgs([]), { state: "open", limit: 20 });
});

await test("parseArgs reads --state and --limit", () => {
  assert.deepEqual(parseArgs(["--state", "all", "--limit", "5"]), { state: "all", limit: 5 });
});

await test("parseArgs rejects an invalid state", () => {
  assert.throws(() => parseArgs(["--state", "draft"]), /open, closed, merged, or all/);
});

await test("checkSummary counts check runs and statuses", () => {
  assert.equal(
    checkSummary([{ conclusion: "SUCCESS" }, { conclusion: "FAILURE" }, { state: "PENDING" }]),
    "1 passed, 1 failed, 1 pending",
  );
});

await test("checkSummary reports no checks", () => {
  assert.equal(checkSummary([]), "no checks");
});

await test("formatPrs prints one compact line per pull request", () => {
  const output = formatPrs([
    {
      number: 95,
      title: "feat: add agent scripts",
      state: "OPEN",
      isDraft: false,
      reviewDecision: "APPROVED",
      headRefName: "feat/88-add-scripts",
      baseRefName: "master",
      checks: "2 passed, 0 failed, 0 pending",
    },
  ]);
  assert.match(output, /#95 \[OPEN\] feat: add agent scripts/);
  assert.match(output, /feat\/88-add-scripts → master/);
  assert.match(output, /review: APPROVED/);
});

await test("formatPrs reports an empty list", () => {
  assert.equal(formatPrs([]), "No pull requests.");
});
