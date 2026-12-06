import assert from "node:assert/strict";
import test from "node:test";

import { formatIssue, parseArgs } from "./issue.ts";

await test("parseArgs reads an issue number", () => {
  assert.deepEqual(parseArgs(["88"]), { issue: 88, comments: false });
});

await test("parseArgs reads --comments", () => {
  assert.deepEqual(parseArgs(["--comments", "88"]), { issue: 88, comments: true });
});

await test("parseArgs rejects a missing issue", () => {
  assert.throws(() => parseArgs([]), /Provide an issue number/);
});

await test("parseArgs rejects an unknown argument", () => {
  assert.throws(() => parseArgs(["--nope"]), /Unknown argument/);
});

await test("formatIssue includes the title, labels, and body", () => {
  const output = formatIssue(
    {
      number: 88,
      title: "Add scripts",
      state: "OPEN",
      author: "alice",
      url: "https://example.com/88",
      labels: ["docs"],
      body: "Body text",
    },
    "5",
    [],
  );
  assert.match(output, /#88 Add scripts/);
  assert.match(output, /5 story points/);
  assert.match(output, /Labels: docs/);
  assert.match(output, /Body text/);
});

await test("formatIssue includes comments", () => {
  const output = formatIssue(
    {
      number: 88,
      title: "Add scripts",
      state: "OPEN",
      author: "alice",
      url: "https://example.com/88",
      labels: [],
      body: "Body",
    },
    null,
    [{ author: "bob", body: "Comment", url: "https://example.com/1" }],
  );
  assert.match(output, /## Comments \(1\)/);
  assert.match(output, /@bob/);
});
