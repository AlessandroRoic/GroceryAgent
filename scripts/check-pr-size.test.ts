import assert from "node:assert/strict";
import test from "node:test";

import { evaluateSize, parseInput } from "./check-pr-size.ts";

const sha = "a".repeat(40);

await test("parseInput reads environment values", () => {
  assert.deepEqual(
    parseInput(
      {
        PR_BASE_SHA: sha,
        STORY_POINTS: "3",
        SIZE_APPROVAL_URL: "https://example.com/approval",
        PR_HEAD_SHA: sha,
      },
      [],
    ),
    {
      base: sha,
      points: "3",
      approvalUrl: "https://example.com/approval",
      head: sha,
    },
  );
});

await test("parseInput falls back to arguments", () => {
  assert.deepEqual(parseInput({}, [sha, "5"]), {
    base: sha,
    points: "5",
    approvalUrl: null,
    head: null,
  });
});

await test("parseInput rejects a missing base", () => {
  assert.throws(() => parseInput({}, []), /base commit SHA/);
});

await test("parseInput rejects an invalid estimate", () => {
  assert.throws(() => parseInput({ PR_BASE_SHA: sha, STORY_POINTS: "4" }, []), /Story points/);
});

await test("evaluateSize passes within the limit", () => {
  assert.deepEqual(evaluateSize(10, 10, "1", null, sha), {
    ok: true,
    message:
      "10/10 (1 story points) changed files (including docs, generated files, and lockfiles).",
  });
});

await test("evaluateSize fails above the limit", () => {
  const result = evaluateSize(11, 10, "1", null, sha);
  assert.equal(result.ok, false);
  assert.match(result.message, /approve-pr-size/);
});

await test("evaluateSize accepts an approval", () => {
  const result = evaluateSize(11, 10, "1", "https://example.com/approval", sha);
  assert.equal(result.ok, true);
  assert.match(result.message, /approved the size exception/);
});
