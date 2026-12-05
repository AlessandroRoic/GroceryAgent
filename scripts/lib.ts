import { execFileSync } from "node:child_process";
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

export function countFiles(output: string): number {
  return output.split("\0").filter(Boolean).length;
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

export function stripLeadingDoubleDash(argv: readonly string[]): readonly string[] {
  return argv[0] === "--" ? argv.slice(1) : argv;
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

export function gh(args: readonly string[]): string {
  try {
    return execFileSync("gh", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    throw new Error(
      errorOutput(error) || (error instanceof Error ? error.message : String(error)),
      { cause: error },
    );
  }
}

export function isMain(metaUrl: string): boolean {
  const entry = process.argv[1];
  return entry !== undefined && metaUrl === pathToFileURL(entry).href;
}
