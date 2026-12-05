import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { errorOutput, isMain, stripLeadingDoubleDash } from "./lib.ts";

type Step = { name: string; command: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function stepsFromPackage(): Step[] {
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
  return check.split(" && ").map((command) => {
    const trimmed = command.trim();
    return { name: trimmed.replace(/^pnpm (run )?/, ""), command: trimmed };
  });
}

export function parseArgs(argv: readonly string[]): {
  only: string | null;
  all: boolean;
} {
  const args = stripLeadingDoubleDash(argv);
  const steps = stepsFromPackage();
  let only: string | null = null;
  let all = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--all") {
      all = true;
    } else if (arg === "--only") {
      const value = args[index + 1];
      if (!value) {
        throw new Error(`--only needs one of: ${steps.map((step) => step.name).join(", ")}.`);
      }
      only = value;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg ?? ""}`);
    }
  }
  if (only && !steps.some((step) => step.name === only)) {
    throw new Error(
      `Unknown step: ${only}. Use one of: ${steps.map((step) => step.name).join(", ")}.`,
    );
  }
  return { only, all };
}

export function lastLines(text: string, count: number): string {
  const lines = text.split("\n");
  return lines.slice(Math.max(0, lines.length - count)).join("\n");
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
  try {
    const { only, all } = parseArgs(process.argv.slice(2));
    const steps = stepsFromPackage();
    const selected = only ? steps.filter((step) => step.name === only) : steps;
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
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (isMain(import.meta.url)) {
  main();
}
