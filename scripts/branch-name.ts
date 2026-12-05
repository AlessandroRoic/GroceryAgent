import { execFileSync } from "node:child_process";

import {
  branchTypes,
  gh,
  isBranchType,
  isMain,
  stripLeadingDoubleDash,
  type BranchType,
} from "./lib.ts";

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
  const args = stripLeadingDoubleDash(argv);
  const [type, issueText, ...flags] = args;
  if (!type || !isBranchType(type)) {
    throw new Error(`Use a branch type: ${branchTypes.join(", ")}.`);
  }
  if (!issueText || !/^[1-9][0-9]*$/.test(issueText)) {
    throw new Error("Provide a positive issue number.");
  }
  for (const flag of flags) {
    if (flag !== "--no-create") {
      throw new Error(`Unknown argument: ${flag}`);
    }
  }
  return {
    type,
    issue: Number(issueText),
    create: !flags.includes("--no-create"),
  };
}

function issueTitle(issue: number): string {
  return gh(["issue", "view", String(issue), "--json", "title", "--jq", ".title"]);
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

function remoteDefaultBranch(): string {
  try {
    return execFileSync("git", ["symbolic-ref", "refs/remotes/origin/HEAD", "--short"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "origin/master";
  }
}

function remoteBranchExists(branch: string): boolean {
  try {
    execFileSync("git", ["show-ref", "--verify", "--quiet", `refs/remotes/origin/${branch}`], {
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
      return;
    }
    execFileSync("git", ["fetch", "origin"], { stdio: "inherit" });
    if (remoteBranchExists(branch)) {
      execFileSync("git", ["switch", "-c", branch, "--track", `origin/${branch}`], {
        stdio: "inherit",
      });
      console.log(`Checked out ${branch} from origin.`);
      return;
    }
    execFileSync("git", ["switch", "-c", branch, remoteDefaultBranch()], {
      stdio: "inherit",
    });
    console.log(`Created ${branch}.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (isMain(import.meta.url)) {
  main();
}
