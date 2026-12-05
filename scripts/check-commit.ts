import { execFileSync, execSync } from "node:child_process";

import { errorOutput, isMain, stripLeadingDoubleDash } from "./lib.ts";

export type CommitCheckInput = { kind: "message"; message: string } | { kind: "last" };

export function parseArgs(argv: readonly string[]): CommitCheckInput {
  const args = stripLeadingDoubleDash(argv);
  let last = false;
  const parts: string[] = [];
  for (const arg of args) {
    if (arg === "--last") {
      last = true;
    } else {
      parts.push(arg);
    }
  }
  if (last && parts.length > 0) {
    throw new Error("Use either a message or --last, not both.");
  }
  if (last) {
    return { kind: "last" };
  }
  const message = parts.join(" ").trim();
  if (!message) {
    throw new Error('Provide a message: pnpm run check:commit -- "feat: add thing"');
  }
  return { kind: "message", message };
}

function lastCommitMessage(): string {
  return execFileSync("git", ["log", "-1", "--pretty=%B"], {
    encoding: "utf8",
  }).trim();
}

function validate(message: string): void {
  try {
    execSync("pnpm exec commitlint", {
      input: message,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    });
    console.log("Commit message OK.");
  } catch (error) {
    console.error(errorOutput(error) || (error instanceof Error ? error.message : String(error)));
    process.exitCode = 1;
  }
}

function main(): void {
  try {
    const input = parseArgs(process.argv.slice(2));
    validate(input.kind === "last" ? lastCommitMessage() : input.message);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (isMain(import.meta.url)) {
  main();
}
