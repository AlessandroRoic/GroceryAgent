import {
  asBoolean,
  asNumber,
  asRecord,
  asString,
  errorStdout,
  gh,
  isMain,
  repoOwnerAndName,
  runMain,
  stripLeadingDoubleDash,
} from "./lib.ts";

export type Check = { name: string; state: string; bucket: string };
export type PrStatus = {
  number: number;
  title: string;
  state: string;
  isDraft: boolean;
  mergeable: string;
  reviewDecision: string | null;
  url: string;
  headRefName: string;
  baseRefName: string;
  checks: Check[];
  unresolvedThreads: number;
};

export function parseArgs(argv: readonly string[]): { pr: number | null } {
  const args = stripLeadingDoubleDash(argv);
  let pr: number | null = null;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--pr") {
      const value = args[index + 1];
      if (!value || !/^[1-9][0-9]*$/.test(value)) {
        throw new Error("--pr needs a positive pull request number.");
      }
      pr = Number(value);
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg ?? ""}`);
    }
  }
  return { pr };
}

function parseCheck(value: unknown): Check {
  const record = asRecord(value);
  return {
    name: asString(record["name"]),
    state: asString(record["state"]),
    bucket: asString(record["bucket"]),
  };
}

function fetchPr(pr: number | null): Omit<PrStatus, "checks" | "unresolvedThreads"> {
  const args = ["pr", "view"];
  if (pr !== null) {
    args.push(String(pr));
  }
  args.push(
    "--json",
    "number,title,state,isDraft,mergeable,reviewDecision,url,headRefName,baseRefName",
  );
  const record = asRecord(JSON.parse(gh(args)));
  return {
    number: asNumber(record["number"]),
    title: asString(record["title"]),
    state: asString(record["state"]),
    isDraft: asBoolean(record["isDraft"]),
    mergeable: asString(record["mergeable"]),
    reviewDecision: record["reviewDecision"] === null ? null : asString(record["reviewDecision"]),
    url: asString(record["url"]),
    headRefName: asString(record["headRefName"]),
    baseRefName: asString(record["baseRefName"]),
  };
}

function parseChecks(output: string): Check[] {
  const parsed: unknown = JSON.parse(output);
  return Array.isArray(parsed) ? parsed.map(parseCheck) : [];
}

function fetchChecks(pr: number): Check[] {
  try {
    return parseChecks(gh(["pr", "checks", String(pr), "--json", "name,state,bucket"]));
  } catch (error) {
    const stdout = errorStdout(error);
    if (!stdout) {
      return [];
    }
    try {
      return parseChecks(stdout);
    } catch {
      return [];
    }
  }
}

function fetchUnresolvedThreads(pr: number): number {
  const { owner, repo } = repoOwnerAndName();
  const query = `
    query($owner: String!, $repo: String!, $number: Int!, $endCursor: String) {
      repository(owner: $owner, name: $repo) {
        pullRequest(number: $number) {
          reviewThreads(first: 100, after: $endCursor) {
            pageInfo { hasNextPage endCursor }
            nodes { isResolved }
          }
        }
      }
    }
  `;
  const output = gh([
    "api",
    "graphql",
    "--paginate",
    "--slurp",
    "-f",
    `query=${query}`,
    "-f",
    `owner=${owner}`,
    "-f",
    `repo=${repo}`,
    "-F",
    `number=${pr}`,
  ]);
  const pages: unknown = JSON.parse(output);
  if (!Array.isArray(pages)) {
    return 0;
  }
  let unresolved = 0;
  for (const page of pages) {
    const record = asRecord(page);
    const data = asRecord(record["data"]);
    const repository = asRecord(data["repository"]);
    const pullRequest = asRecord(repository["pullRequest"]);
    const threads = asRecord(pullRequest["reviewThreads"]);
    const nodes = threads["nodes"];
    if (Array.isArray(nodes)) {
      unresolved += nodes.filter((node) => !asBoolean(asRecord(node)["isResolved"])).length;
    }
  }
  return unresolved;
}

export function formatStatus(status: PrStatus): string {
  const checks = status.checks;
  const passed = checks.filter((check) => check.bucket === "pass").length;
  const failed = checks.filter((check) => check.bucket === "fail").length;
  const pending = checks.filter((check) => check.bucket === "pending").length;
  const skipped = checks.filter(
    (check) => check.bucket === "skipping" || check.bucket === "cancel",
  ).length;
  const summary = [`${passed} passed`, `${failed} failed`, `${pending} pending`];
  if (skipped > 0) {
    summary.push(`${skipped} skipped`);
  }
  const lines = [
    `#${status.number} ${status.title}`,
    `State: ${status.state} · draft: ${status.isDraft ? "yes" : "no"} · mergeable: ${status.mergeable} · review: ${status.reviewDecision || "none"}`,
    `Branch: ${status.headRefName} → ${status.baseRefName}`,
    `URL: ${status.url}`,
    checks.length === 0 ? "Checks: none" : `Checks: ${summary.join(", ")}`,
  ];
  const failing = checks.filter((check) => check.bucket === "fail");
  if (failing.length > 0) {
    lines.push("Failed checks:");
    for (const check of failing) {
      lines.push(`- ${check.name} (${check.state})`);
    }
  }
  lines.push(`Unresolved review threads: ${status.unresolvedThreads}`);
  return lines.join("\n");
}

function main(): void {
  const { pr } = parseArgs(process.argv.slice(2));
  const base = fetchPr(pr);
  const status: PrStatus = {
    ...base,
    checks: fetchChecks(base.number),
    unresolvedThreads: fetchUnresolvedThreads(base.number),
  };
  console.log(formatStatus(status));
}

if (isMain(import.meta.url)) {
  runMain(main);
}
