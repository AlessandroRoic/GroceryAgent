import {
  asBoolean,
  asNumber,
  asRecord,
  asString,
  checkBucket,
  gh,
  isMain,
  parseFlags,
  runMain,
  singleValue,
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
  const parsed = parseFlags(argv, { valueFlags: ["--state", "--limit"] });
  const state = singleValue(parsed, "--state") ?? "open";
  const limitValue = singleValue(parsed, "--limit");
  if (!["open", "closed", "merged", "all"].includes(state)) {
    throw new Error("--state must be open, closed, merged, or all.");
  }
  if (limitValue !== null && !/^[1-9][0-9]*$/.test(limitValue)) {
    throw new Error("--limit needs a positive number.");
  }
  return { state, limit: limitValue === null ? 20 : Number(limitValue) };
}

export function checkSummary(rollup: unknown): string {
  if (!Array.isArray(rollup) || rollup.length === 0) {
    return "no checks";
  }
  let passed = 0;
  let failed = 0;
  let pending = 0;
  let skipped = 0;
  for (const item of rollup) {
    const record = asRecord(item);
    const conclusion = record["conclusion"];
    const state = record["state"];
    const value =
      typeof conclusion === "string" ? conclusion : typeof state === "string" ? state : "";
    const bucket = checkBucket(value);
    if (bucket === "pass") {
      passed += 1;
    } else if (bucket === "fail") {
      failed += 1;
    } else if (bucket === "skipped") {
      skipped += 1;
    } else {
      pending += 1;
    }
  }
  const summary = `${passed} passed, ${failed} failed, ${pending} pending`;
  return skipped > 0 ? `${summary}, ${skipped} skipped` : summary;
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
