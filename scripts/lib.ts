import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const branchTypes = [
  "feat",
  "fix",
  "docs",
  "refactor",
  "test",
  "chore",
  "ci",
  "perf",
  "build",
  "style",
  "revert",
] as const;

export type BranchType = (typeof branchTypes)[number];

export function isBranchType(value: string): value is BranchType {
  return (branchTypes as readonly string[]).includes(value);
}

export const supportedStoryPoints = ["1", "2", "3", "5"] as const;

export type StoryPoints = (typeof supportedStoryPoints)[number];

export function isStoryPoints(value: string): value is StoryPoints {
  return (supportedStoryPoints as readonly string[]).includes(value);
}

export type SizeLimits = Record<string, number>;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function asRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error("Expected an object.");
  }
  return value;
}

export function asString(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Expected a string.");
  }
  return value;
}

export function asNumber(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Expected a number.");
  }
  return value;
}

export function asNumberOrNull(value: unknown): number | null {
  return value === null ? null : asNumber(value);
}

export function asBoolean(value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw new Error("Expected a boolean.");
  }
  return value;
}

export type CheckBucket = "pass" | "fail" | "pending" | "skipped";

export function checkBucket(value: string): CheckBucket {
  switch (value) {
    case "SUCCESS":
    case "NEUTRAL":
    case "pass":
      return "pass";
    case "SKIPPED":
    case "skipping":
      return "skipped";
    case "FAILURE":
    case "CANCELLED":
    case "TIMED_OUT":
    case "ACTION_REQUIRED":
    case "ERROR":
    case "fail":
    case "cancel":
      return "fail";
    default:
      return "pending";
  }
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

export function countFiles(output: string): number {
  return output.split("\0").filter(Boolean).length;
}

export function changedFileCount(base: string): number {
  const output = execFileSync("git", ["diff", "--name-only", "-z", `${base}...HEAD`], {
    encoding: "utf8",
  });
  return countFiles(output);
}

export function formatSummary(count: number, limit: number, points: StoryPoints): string {
  return `${count}/${limit} (${points} story points) changed files (including docs, generated files, and lockfiles).`;
}

export function parseLimits(value: unknown): SizeLimits {
  if (!isRecord(value) || Array.isArray(value)) {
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
  if (!isStoryPoints(points)) {
    throw new Error("Story points must be 1, 2, 3, or 5.");
  }
  const limit = limits[points];
  if (typeof limit !== "number" || !Number.isSafeInteger(limit) || limit <= 0) {
    throw new Error(`No valid limit for ${points} story points in .github/pr-size.json.`);
  }
  return limit;
}

export function readSizeLimit(points: string): number {
  const parsed: unknown = JSON.parse(
    readFileSync(new URL("../.github/pr-size.json", import.meta.url), "utf8"),
  );
  return readLimit(parseLimits(parsed), points);
}

export function stripLeadingDoubleDash(argv: readonly string[]): readonly string[] {
  return argv[0] === "--" ? argv.slice(1) : argv;
}

export type FlagOptions = {
  valueFlags?: readonly string[];
  booleanFlags?: readonly string[];
};

export type ParsedFlags = {
  values: Map<string, string[]>;
  flags: Set<string>;
  positionals: string[];
};

export function parseFlags(argv: readonly string[], options: FlagOptions = {}): ParsedFlags {
  const args = stripLeadingDoubleDash(argv);
  const valueFlags = options.valueFlags ?? [];
  const booleanFlags = options.booleanFlags ?? [];
  const values = new Map<string, string[]>();
  const flags = new Set<string>();
  const positionals: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === undefined) {
      continue;
    }
    if (booleanFlags.includes(arg)) {
      flags.add(arg);
    } else if (valueFlags.includes(arg)) {
      const value = args[index + 1];
      if (value === undefined) {
        throw new Error(`${arg} needs a value.`);
      }
      const existing = values.get(arg) ?? [];
      existing.push(value);
      values.set(arg, existing);
      index += 1;
    } else if (arg.startsWith("--")) {
      throw new Error(`Unknown argument: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }
  return { values, flags, positionals };
}

export function singleValue(parsed: ParsedFlags, flag: string): string | null {
  const values = parsed.values.get(flag);
  if (!values || values.length === 0) {
    return null;
  }
  if (values.length > 1) {
    throw new Error(`${flag} can be used once.`);
  }
  return values[0] ?? null;
}

export function errorOutput(error: unknown): string {
  if (typeof error !== "object" || error === null) {
    return "";
  }
  const stdout: unknown = Reflect.get(error, "stdout");
  const stderr: unknown = Reflect.get(error, "stderr");
  return [stdout, stderr]
    .filter((value): value is string => typeof value === "string")
    .join("")
    .trim();
}

export function errorStdout(error: unknown): string {
  if (typeof error !== "object" || error === null) {
    return "";
  }
  const stdout: unknown = Reflect.get(error, "stdout");
  return typeof stdout === "string" ? stdout.trim() : "";
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function compactBody(body: string): string {
  const compact = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<details>[\s\S]*?<\/details>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!compact) {
    return "(no text)";
  }
  return truncate(compact, 2000);
}

export function lastLines(text: string, count: number): string {
  const lines = text.split("\n");
  return lines.slice(Math.max(0, lines.length - count)).join("\n");
}

export function gh(args: readonly string[]): string {
  try {
    return execFileSync("gh", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 50 * 1024 * 1024,
    }).trim();
  } catch (error) {
    throw new Error(
      errorOutput(error) || (error instanceof Error ? error.message : String(error)),
      { cause: error },
    );
  }
}

export function repoName(): string {
  return gh(["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
}

export function repoOwnerAndName(): { owner: string; repo: string } {
  const [owner, repo] = repoName().split("/");
  if (!owner || !repo) {
    throw new Error("Could not read the repository name.");
  }
  return { owner, repo };
}

export function pullRequestNumber(): number {
  try {
    const value = gh(["pr", "view", "--json", "number", "--jq", ".number"]);
    const number = Number(value);
    if (Number.isSafeInteger(number) && number > 0) {
      return number;
    }
  } catch {
    // Fall through to the actionable error below.
  }
  throw new Error("No open pull request for the current branch. Pass --pr <number>.");
}

export function fetchStoryPoints(issue: number): StoryPoints | null {
  const repo = repoName();
  const json = gh([
    "api",
    `repos/${repo}/issues/${issue}/issue-field-values`,
    "--paginate",
    "--slurp",
  ]);
  return storyPointsFromFields(JSON.parse(json));
}

export function baseBranch(): string {
  try {
    return execFileSync("git", ["symbolic-ref", "refs/remotes/origin/HEAD", "--short"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    for (const candidate of ["origin/master", "origin/main"]) {
      try {
        execFileSync("git", ["show-ref", "--verify", "--quiet", `refs/remotes/${candidate}`], {
          stdio: "ignore",
        });
        return candidate;
      } catch {
        // Try the next candidate.
      }
    }
    return "origin/master";
  }
}

export function currentBranch(): string {
  return execFileSync("git", ["branch", "--show-current"], {
    encoding: "utf8",
  }).trim();
}

export function isMain(metaUrl: string): boolean {
  const entry = process.argv[1];
  return entry !== undefined && metaUrl === pathToFileURL(entry).href;
}

export function runMain(main: () => void): void {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
