import { execFileSync, execSync } from "node:child_process";
import { pathToFileURL } from "node:url";

function parseArgs(argv: readonly string[]): {
  message: string;
  last: boolean;
} {
  const args = argv[0] === "--" ? argv.slice(1) : argv;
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
    return { message: "", last: true };
  }
  const message = parts.join(" ").trim();
  if (!message) {
    throw new Error('Provide a message: pnpm run check:commit -- "feat: add thing"');
  }
  return { message, last: false };
}

function lastCommitMessage(): string {
  return execFileSync("git", ["log", "-1", "--pretty=%B"], {
    encoding: "utf8",
  }).trim();
}

function outputOf(error: unknown): string {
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

function validate(message: string): void {
  try {
    execSync("pnpm exec commitlint", {
      input: message,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    });
    console.log("Commit message OK.");
  } catch (error) {
    console.error(outputOf(error) || (error instanceof Error ? error.message : String(error)));
    process.exitCode = 1;
  }
}

function main(): void {
  try {
    const { message, last } = parseArgs(process.argv.slice(2));
    validate(last ? lastCommitMessage() : message);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
