import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { errorOutput, isMain, isRecord, lastLines, parseFlags, runMain } from "./lib.ts";

type Step = { name: string; command: string };

export function stepsFromPackage(): Step[] {
  const parsed: unknown = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  if (!isRecord(parsed) || !isRecord(parsed["scripts"])) {
    throw new Error("package.json is missing the scripts section.");
  }
  const check = parsed["scripts"]["check"];
  if (typeof check !== "string") {
    throw new Error("package.json is missing the check script.");
  }
  return check.split(/\s*&&\s*/).map((command) => {
    const trimmed = command.trim();
    return { name: trimmed.replace(/^pnpm (run )?/, ""), command: trimmed };
  });
}

export function parseArgs(argv: readonly string[]): {
  only: string[];
  all: boolean;
} {
  const parsed = parseFlags(argv, {
    valueFlags: ["--only"],
    booleanFlags: ["--all"],
  });
  const steps = stepsFromPackage();
  const stepNames = steps.map((step) => step.name);
  const only: string[] = [];
  for (const value of parsed.values.get("--only") ?? []) {
    const names = value
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
    if (names.length === 0) {
      throw new Error(`--only needs one of: ${stepNames.join(", ")}.`);
    }
    for (const name of names) {
      if (!stepNames.includes(name)) {
        throw new Error(`Unknown step: ${name}. Use one of: ${stepNames.join(", ")}.`);
      }
      only.push(name);
    }
  }
  return { only, all: parsed.flags.has("--all") };
}

function runStep(step: Step): boolean {
  try {
    execSync(step.command, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 50 * 1024 * 1024,
    });
    console.log(`✓ ${step.name}`);
    return true;
  } catch (error) {
    console.log(`✗ ${step.name}`);
    const output = errorOutput(error);
    console.error(
      output ? lastLines(output, 50) : error instanceof Error ? error.message : String(error),
    );
    return false;
  }
}

function main(): void {
  const { only, all } = parseArgs(process.argv.slice(2));
  const steps = stepsFromPackage();
  const selected = only.length > 0 ? steps.filter((step) => only.includes(step.name)) : steps;
  let failed = 0;
  for (const step of selected) {
    if (!runStep(step)) {
      failed += 1;
      if (!all) {
        break;
      }
    }
  }
  if (failed > 0) {
    console.error(`${failed} of ${selected.length} checks failed.`);
    process.exitCode = 1;
  } else {
    console.log("All checks passed.");
  }
}

if (isMain(import.meta.url)) {
  runMain(main);
}
