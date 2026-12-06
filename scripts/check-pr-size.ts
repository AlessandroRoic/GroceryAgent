import { execFileSync } from "node:child_process";

import {
  changedFileCount,
  formatSummary,
  isMain,
  isStoryPoints,
  readSizeLimit,
  runMain,
  type StoryPoints,
} from "./lib.ts";

export type SizeInput = {
  base: string;
  points: StoryPoints;
  approvalUrl: string | null;
  head: string | null;
};

export function parseInput(
  env: Record<string, string | undefined>,
  argv: readonly string[],
): SizeInput {
  const base = env["PR_BASE_SHA"] ?? argv[0];
  if (!base || !/^[a-f\d]{40}$/i.test(base)) {
    throw new Error("Provide the base commit SHA as PR_BASE_SHA or the first argument.");
  }
  const points = env["STORY_POINTS"] ?? argv[1];
  if (!points || !isStoryPoints(points)) {
    throw new Error(
      "Set one supported estimate in the linked issue: Story points must be 1, 2, 3, or 5.",
    );
  }
  return {
    base,
    points,
    approvalUrl: env["SIZE_APPROVAL_URL"] || null,
    head: env["PR_HEAD_SHA"] ?? null,
  };
}

export function evaluateSize(
  files: number,
  limit: number,
  points: StoryPoints,
  approvalUrl: string | null,
  head: string,
): { ok: boolean; message: string } {
  const summary = formatSummary(files, limit, points);
  if (files <= limit) {
    return { ok: true, message: summary };
  }
  if (approvalUrl) {
    return {
      ok: true,
      message: `${summary}\nRepository owner approved the size exception: ${approvalUrl}`,
    };
  }
  return {
    ok: false,
    message: `${summary}\nTo approve this size exception, the repository owner can comment on this PR:\n/approve-pr-size ${head}\nThen re-run the failed PR size job.`,
  };
}

function main(): void {
  const input = parseInput(process.env, process.argv.slice(2));
  const limit = readSizeLimit(input.points);
  const files = changedFileCount(input.base);
  const head =
    input.head ?? execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  const result = evaluateSize(files, limit, input.points, input.approvalUrl, head);
  if (result.ok) {
    console.info(result.message);
  } else {
    console.error(result.message);
    process.exitCode = 1;
  }
}

if (isMain(import.meta.url)) {
  runMain(main);
}
