import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { countFiles, formatSummary, isStoryPoints, parseLimits, readLimit } from "./lib.ts";

const base = process.env["PR_BASE_SHA"] ?? process.argv[2];
if (!base || !/^[a-f\d]{40}$/i.test(base)) {
  throw new Error("Provide the base commit SHA as PR_BASE_SHA or the first argument.");
}
const points = process.env["STORY_POINTS"] ?? process.argv[3];
if (!points || !isStoryPoints(points)) {
  throw new Error(
    "Set one supported estimate in the linked issue: Story points must be 1, 2, 3, or 5.",
  );
}
const parsed: unknown = JSON.parse(
  readFileSync(new URL("../.github/pr-size.json", import.meta.url), "utf8"),
);
const limit = readLimit(parseLimits(parsed), points);
const files = countFiles(
  execFileSync("git", ["diff", "--name-only", "-z", `${base}...HEAD`], {
    encoding: "utf8",
  }),
);
console.info(formatSummary(files, limit, points));
if (files > limit) {
  const approval = process.env["SIZE_APPROVAL_URL"];
  if (approval) {
    console.info(`Repository owner approved the size exception: ${approval}`);
  } else {
    const head =
      process.env["PR_HEAD_SHA"] ??
      execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    console.error(
      `To approve this size exception, the repository owner can comment on this PR:\n/approve-pr-size ${head}\nThen re-run the failed PR size job.`,
    );
    process.exitCode = 1;
  }
}
