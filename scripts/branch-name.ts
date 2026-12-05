import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const branchTypes = [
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

export function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) {
    return "issue";
  }
  if (slug.length <= 50) {
    return slug;
  }
  const truncated = slug.slice(0, 50);
  const lastHyphen = truncated.lastIndexOf("-");
  const boundary = lastHyphen > 0 ? truncated.slice(0, lastHyphen) : truncated;
  return boundary.replace(/-+$/g, "");
}

export function branchName(type: BranchType, issue: number, title: string): string {
  return `${type}/${issue}-${slugify(title)}`;
}

export function parseArgs(argv: readonly string[]): {
  type: BranchType;
  issue: number;
  create: boolean;
} {
  const args = argv[0] === "--" ? argv.slice(1) : argv;
  const [type, issueText, ...flags] = args;
  if (!type || !isBranchType(type)) {
    throw new Error(`Use a branch type: ${branchTypes.join(", ")}.`);
  }
  if (!issueText || !/^[1-9][0-9]*$/.test(issueText)) {
    throw new Error("Provide a positive issue number.");
  }
  return {
    type,
    issue: Number(issueText),
    create: !flags.includes("--no-create"),
  };
}

function issueTitle(issue: number): string {
  return execFileSync("gh", ["issue", "view", String(issue), "--json", "title", "--jq", ".title"], {
    encoding: "utf8",
  }).trim();
}

function branchExists(branch: string): boolean {
  try {
    execFileSync("git", ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`], {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function main(): void {
  try {
    const { type, issue, create } = parseArgs(process.argv.slice(2));
    const branch = branchName(type, issue, issueTitle(issue));
    if (!create) {
      console.log(branch);
      return;
    }
    if (branchExists(branch)) {
      execFileSync("git", ["switch", branch], { stdio: "inherit" });
      console.log(`Switched to ${branch}.`);
    } else {
      execFileSync("git", ["switch", "-c", branch], { stdio: "inherit" });
      console.log(`Created ${branch}.`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
