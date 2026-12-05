import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import {
  branchTypes,
  countFiles,
  formatSummary,
  gh,
  isMain,
  isRecord,
  isStoryPoints,
  parseLimits,
  readLimit,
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

export function storyPointsFromFields(value: unknown): StoryPoints | null {
  if (!Array.isArray(value)) {
    throw new Error("Could not read the issue fields.");
  }
  const flattened: unknown[] = [];
  for (const page of value) {
    if (Array.isArray(page)) {
      flattened.push(...Array.from(page, (item: unknown) => item));
    }
  }
  const matches = flattened.filter(
    (field) =>
      isRecord(field) &&
      field["issue_field_name"] === "Story points" &&
      field["data_type"] === "single_select",
  );
  if (matches.length !== 1) {
    return null;
  }
  const first = matches[0];
  if (!isRecord(first)) {
    return null;
  }
  const option = first["single_select_option"];
  if (!isRecord(option) || typeof option["name"] !== "string" || !isStoryPoints(option["name"])) {
    return null;
  }
  return option["name"];
}

function storyPoints(issue: number): StoryPoints {
  const repo = gh(["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
  const fieldsJson = gh([
    "api",
    `repos/${repo}/issues/${issue}/issue-field-values`,
    "--paginate",
    "--slurp",
  ]);
  const parsed: unknown = JSON.parse(fieldsJson);
  const points = storyPointsFromFields(parsed);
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

if (isMain(import.meta.url)) {
  main();
}
