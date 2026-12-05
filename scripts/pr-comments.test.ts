import assert from "node:assert/strict";
import test from "node:test";

import type { IssueComment, ReviewThread } from "./pr-comments.ts";
import {
  filterThreads,
  formatIssueComments,
  formatThreads,
  parseArgs,
  parseIssueCommentLine,
  parseThreadLine,
} from "./pr-comments.ts";

function thread(overrides: Partial<ReviewThread> = {}): ReviewThread {
  return {
    id: "T1",
    path: "src/foo.ts",
    line: 42,
    isResolved: false,
    isOutdated: false,
    commentsCount: 2,
    author: "reviewer",
    isBot: false,
    body: "Please rename this.",
    diffHunk: "@@ -1 +1 @@\n-const a = 1;\n+const b = 1;",
    url: "https://example.com/1",
    ...overrides,
  };
}

await test("filterThreads keeps only unresolved threads", () => {
  const threads = [thread(), thread({ id: "T2", isResolved: true })];
  assert.deepEqual(
    filterThreads(threads).map((item) => item.id),
    ["T1"],
  );
});

await test("formatThreads includes the file, line, author, body, and thread id", () => {
  const output = formatThreads([thread()]);
  assert.match(output, /src\/foo\.ts:42/);
  assert.match(output, /@reviewer/);
  assert.match(output, /Please rename this\./);
  assert.match(output, /Thread: T1/);
});

await test("formatThreads marks outdated threads and bots", () => {
  const output = formatThreads([thread({ isOutdated: true, isBot: true })]);
  assert.match(output, /outdated/);
  assert.match(output, /\(bot\)/);
});

await test("formatThreads strips HTML comments and details blocks", () => {
  const output = formatThreads([
    thread({
      body: "Real text\n<!-- hidden -->\n<details>long prompt</details>",
    }),
  ]);
  assert.match(output, /Real text/);
  assert.doesNotMatch(output, /hidden/);
  assert.doesNotMatch(output, /long prompt/);
});

await test("formatThreads includes the changed diff hunk", () => {
  const output = formatThreads([thread()]);
  assert.match(output, /```diff/);
  assert.match(output, /-const a = 1;/);
  assert.match(output, /\+const b = 1;/);
});

await test("formatThreads reports when there are no unresolved threads", () => {
  assert.equal(formatThreads([]), "No unresolved review threads.");
});

await test("formatIssueComments includes the author and body", () => {
  const comments: IssueComment[] = [
    {
      author: "alice",
      isBot: false,
      body: "Looks good.",
      url: "https://example.com/2",
    },
  ];
  const output = formatIssueComments(comments);
  assert.match(output, /@alice/);
  assert.match(output, /Looks good\./);
});

await test("parseThreadLine validates a JSON line", () => {
  const parsed = parseThreadLine(JSON.stringify(thread()));
  assert.equal(parsed.id, "T1");
  assert.equal(parsed.line, 42);
  assert.equal(parsed.diffHunk, "@@ -1 +1 @@\n-const a = 1;\n+const b = 1;");
});

await test("parseThreadLine rejects a missing field", () => {
  assert.throws(() => parseThreadLine(JSON.stringify({ id: "T1" })), /Expected a string/);
});

await test("parseIssueCommentLine validates a JSON line", () => {
  const parsed = parseIssueCommentLine(
    JSON.stringify({
      author: "alice",
      isBot: false,
      body: "Hi",
      url: "https://example.com/3",
    }),
  );
  assert.equal(parsed.author, "alice");
});

await test("parseArgs reads --pr and --include-issue-comments", () => {
  assert.deepEqual(parseArgs(["--pr", "95", "--include-issue-comments"]), {
    pr: 95,
    includeIssueComments: true,
  });
});

await test("parseArgs rejects an invalid --pr", () => {
  assert.throws(() => parseArgs(["--pr", "0"]), /positive pull request number/);
});

await test("parseArgs rejects an unknown argument", () => {
  assert.throws(() => parseArgs(["--nope"]), /Unknown argument/);
});
