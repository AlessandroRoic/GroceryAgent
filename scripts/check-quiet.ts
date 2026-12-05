import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const steps = [
  { name: "format", command: "pnpm run format:check" },
  { name: "names", command: "pnpm run check:names" },
  { name: "lint", command: "pnpm run lint" },
  { name: "typecheck", command: "pnpm run typecheck" },
  { name: "test", command: "pnpm test" },
  { name: "build", command: "pnpm run build" },
  { name: "test:browser", command: "pnpm run test:browser" },
] as const;

type Step = (typeof steps)[number];

function parseArgs(argv: readonly string[]): {
  only: string | null;
  all: boolean;
} {
  const args = argv[0] === "--" ? argv.slice(1) : argv;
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

function lastLines(text: string, count: number): string {
  const lines = text.split("\n");
  return lines.slice(Math.max(0, lines.length - count)).join("\n");
}

function runStep(step: Step): boolean {
  try {
    execSync(step.command, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    console.log(`✓ ${step.name}`);
    return true;
  } catch (error) {
    console.log(`✗ ${step.name}`);
    const output = outputOf(error);
    console.error(
      output ? lastLines(output, 50) : error instanceof Error ? error.message : String(error),
    );
    return false;
  }
}

function main(): void {
  try {
    const { only, all } = parseArgs(process.argv.slice(2));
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
