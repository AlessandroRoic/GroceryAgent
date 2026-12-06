import { execFileSync } from "node:child_process";

import { validateMessage } from "./check-commit.ts";
import { isMain, runMain, stripLeadingDoubleDash } from "./lib.ts";

export function parseArgs(argv: readonly string[]): { message: string } {
  const args = stripLeadingDoubleDash(argv);
  const message = args.join(" ").trim();
  if (!message) {
    throw new Error('Provide a message: pnpm run commit -- "feat: add thing"');
  }
  return { message };
}

function main(): void {
  const { message } = parseArgs(process.argv.slice(2));
  validateMessage(message);
  execFileSync("git", ["commit", "-m", message], { stdio: "inherit" });
  const hash = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
  console.log(`Committed ${hash}.`);
}

if (isMain(import.meta.url)) {
  runMain(main);
}
