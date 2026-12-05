import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export type SizeLimits = Record<string, number>;

export function parseIssueFromBranch(branch: string): number {
  const match =
    /^(?:feat|fix|docs|refactor|test|chore|ci|perf|build|style|revert)\/([1-9][0-9]*)-/.exec(
      branch,
    );
  if (!match || !match[1]) {
    throw new Error("Branch name must be <type>/<issue-number>-<slug>.");
  }
  return Number(match[1]);
}

export function countFiles(output: string): number {
  return output.split("\0").filter(Boolean).length;
}

export function formatSummary(count: number, limit: number, points: string): string {
  return `${count}/${limit} (${points} story points) changed files (including docs, generated files, and lockfiles).`;
}

export function parseLimits(value: unknown): SizeLimits {
  if (typeof value !== "object" || value === null) {
    throw new Error("Invalid .github/pr-size.json.");
  }
  const limits: SizeLimits = {};
  for (const [key, limit] of Object.entries(value)) {
    if (typeof limit !== "number" || !Number.isSafeInteger(limit) || limit <= 0) {
      throw new Error("Invalid .github/pr-size.json.");
    }
    limits[key] = limit;
  }
  return limits;
}

export function readLimit(limits: SizeLimits, points: string): number {
  const limit = limits[points];
  if (typeof limit !== "number" || !Number.isSafeInteger(limit) || limit <= 0) {
    throw new Error("Story points must be 1, 2, 3, or 5.");
  }
  return limit;
}

function gh(args: readonly string[]): string {
  return execFileSync("gh", args, { encoding: "utf8" }).trim();
}

function storyPoints(issue: number): string {
  const repo = gh(["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
  const points = gh([
    "api",
    `repos/${repo}/issues/${issue}/issue-field-values`,
    "--jq",
    '.[] | select(.issue_field_name == "Story points" and .data_type == "single_select") | .single_select_option.name',
  ]);
  if (!points) {
    throw new Error(`Set the Story points field on issue #${issue} to 1, 2, 3, or 5.`);
  }
  return points;
}

function parseArgs(argv: readonly string[]): { points: string | null } {
  const args = argv[0] === "--" ? argv.slice(1) : argv;
  let points: string | null = null;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--points") {
      const value = args[index + 1];
      if (!value || !/^(1|2|3|5)$/.test(value)) {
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
  try {
    const { points: override } = parseArgs(process.argv.slice(2));
    const branch = execFileSync("git", ["branch", "--show-current"], {
      encoding: "utf8",
    }).trim();
    const issue = parseIssueFromBranch(branch);
    const points = override ?? storyPoints(issue);
    const base = execFileSync("git", ["merge-base", "origin/master", "HEAD"], {
      encoding: "utf8",
    }).trim();
    const output = execFileSync("git", ["diff", "--name-only", "-z", `${base}...HEAD`], {
      encoding: "utf8",
    });
    const count = countFiles(output);
    const parsed: unknown = JSON.parse(
      readFileSync(new URL("../.github/pr-size.json", import.meta.url), "utf8"),
    );
    const limit = readLimit(parseLimits(parsed), points);
    console.log(formatSummary(count, limit, points));
    if (count > limit) {
      console.error(`Reduce the diff to ${limit} files or update the issue estimate.`);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
