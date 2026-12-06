import {
  asBoolean,
  asNumber,
  asRecord,
  asString,
  gh,
  isMain,
  runMain,
  stripLeadingDoubleDash,
} from "./lib.ts";

export type PrSummary = {
  number: number;
  title: string;
  state: string;
  isDraft: boolean;
  reviewDecision: string | null;
  headRefName: string;
  baseRefName: string;
  checks: string;
};

export function parseArgs(argv: readonly string[]): {
  state: string;
  limit: number;
} {
  const args = stripLeadingDoubleDash(argv);
  let state = "open";
  let limit = 20;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--state") {
      const value = args[index + 1];
      if (!value || !["open", "closed", "merged", "all"].includes(value)) {
        throw new Error("--state must be open, closed, merged, or all.");
      }
      state = value;
      index += 1;
    } else if (arg === "--limit") {
      const value = args[index + 1];
      if (!value || !/^[1-9][0-9]*$/.test(value)) {
        throw new Error("--limit needs a positive number.");
      }
      limit = Number(value);
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg ?? ""}`);
    }
  }
  return { state, limit };
}

export function checkSummary(rollup: unknown): string {
  if (!Array.isArray(rollup) || rollup.length === 0) {
    return "no checks";
  }
  let passed = 0;
  let failed = 0;
  let pending = 0;
  for (const item of rollup) {
    const record = asRecord(item);
    const conclusion = record["conclusion"];
    const state = record["state"];
    const value =
      typeof conclusion === "string" ? conclusion : typeof state === "string" ? state : "";
    if (value === "SUCCESS" || value === "NEUTRAL" || value === "SKIPPED") {
      passed += 1;
    } else if (
      value === "FAILURE" ||
      value === "CANCELLED" ||
      value === "TIMED_OUT" ||
      value === "ACTION_REQUIRED" ||
      value === "ERROR"
    ) {
      failed += 1;
    } else {
      pending += 1;
    }
  }
  return `${passed} passed, ${failed} failed, ${pending} pending`;
}

function fetchPrs(state: string, limit: number): PrSummary[] {
  const parsed: unknown = JSON.parse(
    gh([
      "pr",
      "list",
      "--state",
      state,
      "--limit",
      String(limit),
      "--json",
      "number,title,state,isDraft,reviewDecision,headRefName,baseRefName,statusCheckRollup",
    ]),
  );
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.map((value) => {
    const record = asRecord(value);
    return {
      number: asNumber(record["number"]),
      title: asString(record["title"]),
      state: asString(record["state"]),
      isDraft: asBoolean(record["isDraft"]),
      reviewDecision: record["reviewDecision"] === null ? null : asString(record["reviewDecision"]),
      headRefName: asString(record["headRefName"]),
      baseRefName: asString(record["baseRefName"]),
      checks: checkSummary(record["statusCheckRollup"]),
    };
  });
}

export function formatPrs(prs: readonly PrSummary[]): string {
  if (prs.length === 0) {
    return "No pull requests.";
  }
  return prs
    .map((pr) => {
      const draft = pr.isDraft ? " draft" : "";
      const review = pr.reviewDecision || "none";
      return `#${pr.number} [${pr.state}${draft}] ${pr.title} (${pr.headRefName} → ${pr.baseRefName}) · checks: ${pr.checks} · review: ${review}`;
    })
    .join("\n");
}

function main(): void {
  const { state, limit } = parseArgs(process.argv.slice(2));
  console.log(formatPrs(fetchPrs(state, limit)));
}

if (isMain(import.meta.url)) {
  runMain(main);
}
