import assert from "node:assert/strict";
import test from "node:test";

import { formatLogs, formatRun, parseArgs, parseLogLine } from "./ci-log.ts";

await test("parseArgs defaults to the latest run and 30 lines", () => {
  assert.deepEqual(parseArgs([]), { run: null, tail: 30 });
});

await test("parseArgs reads --run and --tail", () => {
  assert.deepEqual(parseArgs(["--run", "123", "--tail", "10"]), { run: 123, tail: 10 });
});

await test("parseArgs rejects an invalid run", () => {
  assert.throws(() => parseArgs(["--run", "0"]), /positive run id/);
});

await test("parseArgs rejects an invalid tail", () => {
  assert.throws(() => parseArgs(["--tail", "0"]), /positive line count/);
});

await test("formatRun lists failed jobs and steps", () => {
  const output = formatRun({
    workflow: "Project checks",
    status: "completed",
    conclusion: "failure",
    url: "https://example.com/run",
    jobs: [
      {
        name: "Checks (ubuntu-latest)",
        conclusion: "failure",
        steps: [
          { name: "pnpm run check", conclusion: "failure" },
          { name: "Checkout", conclusion: "success" },
        ],
      },
      { name: "PR size", conclusion: "success", steps: [] },
    ],
  });
  assert.match(output, /Project checks: completed \(failure\)/);
  assert.match(output, /Checks \(ubuntu-latest\)/);
  assert.match(output, /pnpm run check/);
  assert.doesNotMatch(output, /PR size/);
});

await test("formatRun reports no failed jobs", () => {
  const output = formatRun({
    workflow: "Project checks",
    status: "completed",
    conclusion: "success",
    url: "https://example.com/run",
    jobs: [],
  });
  assert.match(output, /No failed jobs/);
});

await test("parseLogLine splits the job, step, and message", () => {
  assert.deepEqual(parseLogLine("job\tstep\t2025-01-01 message"), {
    job: "job",
    step: "step",
    message: "2025-01-01 message",
  });
});

await test("parseLogLine rejects a line without tabs", () => {
  assert.equal(parseLogLine("plain"), null);
});

await test("formatLogs keeps the tail of each failed step", () => {
  const log = ["job\tstep\tone", "job\tstep\ttwo", "job\tstep\tthree", "other\tstep\tfour"].join(
    "\n",
  );
  const output = formatLogs(log, 2);
  assert.match(output, /### job \/ step/);
  assert.match(output, /two/);
  assert.match(output, /three/);
  assert.doesNotMatch(output, /one/);
  assert.match(output, /### other \/ step/);
});
