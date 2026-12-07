import assert from "node:assert/strict";
import test from "node:test";

import { formatStatus, parseArgs, type PrStatus } from "./pr-status.ts";

function status(overrides: Partial<PrStatus> = {}): PrStatus {
  return {
    number: 95,
    title: "feat: add agent scripts",
    state: "OPEN",
    isDraft: false,
    mergeable: "MERGEABLE",
    reviewDecision: "APPROVED",
    url: "https://example.com/95",
    headRefName: "feat/88-add-scripts",
    baseRefName: "master",
    checks: [],
    unresolvedThreads: 0,
    ...overrides,
  };
}

await test("parseArgs defaults to the current branch", () => {
  assert.deepEqual(parseArgs([]), { pr: null });
});

await test("parseArgs reads --pr", () => {
  assert.deepEqual(parseArgs(["--pr", "95"]), { pr: 95 });
});

await test("parseArgs rejects an invalid --pr", () => {
  assert.throws(() => parseArgs(["--pr", "0"]), /positive pull request number/);
});

await test("formatStatus includes the branch, review, and thread count", () => {
  const output = formatStatus(status());
  assert.match(output, /#95 feat: add agent scripts/);
  assert.match(output, /feat\/88-add-scripts → master/);
  assert.match(output, /review: APPROVED/);
  assert.match(output, /Unresolved review threads: 0/);
});

await test("formatStatus summarizes checks and lists failures", () => {
  const output = formatStatus(
    status({
      checks: [
        { name: "Checks (ubuntu-latest)", state: "SUCCESS", bucket: "pass" },
        { name: "Checks (windows-latest)", state: "FAILURE", bucket: "fail" },
        { name: "PR size", state: "PENDING", bucket: "pending" },
      ],
    }),
  );
  assert.match(output, /1 passed, 1 failed, 1 pending/);
  assert.match(output, /Failed checks:/);
  assert.match(output, /Checks \(windows-latest\) \(FAILURE\)/);
});
