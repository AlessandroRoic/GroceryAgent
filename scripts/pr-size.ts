import { execFileSync } from "node:child_process";

import {
  baseBranch,
  branchTypes,
  changedFileCount,
  currentBranch,
  fetchStoryPoints,
  formatSummary,
  isMain,
  isStoryPoints,
  readSizeLimit,
  runMain,
  stripLeadingDoubleDash,
  type StoryPoints,
} from "./lib.ts";

const branchPattern = new RegExp(`^(?:${branchTypes.join("|")})/([1-9][0-9]*)-`);

export function parseIssueFromBranch(branch: string): number {
  const match = branchPattern.exec(branch);
  if (!match || !match[1]) {
    throw new Error("Branch name must be <type>/<issue-number>-<slug>.");
  }
  return Number(match[1]);
}

function storyPoints(issue: number): StoryPoints {
  const points = fetchStoryPoints(issue);
  if (!points) {
    throw new Error(`Set the Story points field on issue #${issue} to 1, 2, 3, or 5.`);
  }
  return points;
}

export function parseArgs(argv: readonly string[]): {
  points: StoryPoints | null;
} {
  const args = stripLeadingDoubleDash(argv);
  let points: StoryPoints | null = null;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--points") {
      const value = args[index + 1];
      if (!value || !isStoryPoints(value)) {
        throw new Error("--points must be 1, 2, 3, or 5.");
      }
      points = value;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg ?? ""}`);
    }
  }
  return { points };
}

function main(): void {
  const { points: override } = parseArgs(process.argv.slice(2));
  const issue = parseIssueFromBranch(currentBranch());
  const points = override ?? storyPoints(issue);
  const base = execFileSync("git", ["merge-base", baseBranch(), "HEAD"], {
    encoding: "utf8",
  }).trim();
  const count = changedFileCount(base);
  const limit = readSizeLimit(points);
  console.log(formatSummary(count, limit, points));
  if (count > limit) {
    console.error(`Reduce the diff to ${limit} files or update the issue estimate.`);
    process.exitCode = 1;
  }
}

if (isMain(import.meta.url)) {
  runMain(main);
}
