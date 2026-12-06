import assert from "node:assert/strict";
import test from "node:test";

import { parseArgs, resolveBody } from "./reply-thread.ts";

await test("parseArgs reads a thread id and body", () => {
  assert.deepEqual(parseArgs(["T1", "--body", "Fixed"]), {
    threadId: "T1",
    body: "Fixed",
    bodyFile: null,
  });
});

await test("parseArgs reads a body file", () => {
  assert.deepEqual(parseArgs(["--body-file", "reply.md", "T1"]), {
    threadId: "T1",
    body: null,
    bodyFile: "reply.md",
  });
});

await test("parseArgs rejects a missing thread id", () => {
  assert.throws(() => parseArgs(["--body", "Fixed"]), /review thread id/);
});

await test("parseArgs rejects missing body input", () => {
  assert.throws(() => parseArgs(["T1"]), /--body or --body-file/);
});

await test("parseArgs rejects both body inputs", () => {
  assert.throws(() => parseArgs(["T1", "--body", "Fixed", "--body-file", "reply.md"]), /either/);
});

await test("resolveBody returns the inline body", () => {
  assert.equal(resolveBody({ threadId: "T1", body: "Fixed", bodyFile: null }), "Fixed");
});
