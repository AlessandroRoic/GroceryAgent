import {
  asNumber,
  asRecord,
  asString,
  gh,
  isMain,
  parseFlags,
  runMain,
  singleValue,
} from "./lib.ts";

export type IssueSummary = {
  number: number;
  title: string;
  state: string;
  labels: string[];
};

export function parseArgs(argv: readonly string[]): {
  label: string | null;
  state: string;
  limit: number;
} {
  const parsed = parseFlags(argv, {
    valueFlags: ["--label", "--state", "--limit"],
  });
  const label = singleValue(parsed, "--label");
  const state = singleValue(parsed, "--state") ?? "open";
  const limitValue = singleValue(parsed, "--limit");
  if (!["open", "closed", "all"].includes(state)) {
    throw new Error("--state must be open, closed, or all.");
  }
  if (limitValue !== null && !/^[1-9][0-9]*$/.test(limitValue)) {
    throw new Error("--limit needs a positive number.");
  }
  return { label, state, limit: limitValue === null ? 20 : Number(limitValue) };
}

function fetchIssues(label: string | null, state: string, limit: number): IssueSummary[] {
  const args = [
    "issue",
    "list",
    "--state",
    state,
    "--limit",
    String(limit),
    "--json",
    "number,title,state,labels",
  ];
  if (label) {
    args.push("--label", label);
  }
  const parsed: unknown = JSON.parse(gh(args));
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.map((value) => {
    const record = asRecord(value);
    const labels = record["labels"];
    return {
      number: asNumber(record["number"]),
      title: asString(record["title"]),
      state: asString(record["state"]),
      labels: Array.isArray(labels) ? labels.map((item) => asString(asRecord(item)["name"])) : [],
    };
  });
}

export function formatIssues(issues: readonly IssueSummary[]): string {
  if (issues.length === 0) {
    return "No issues.";
  }
  return issues
    .map((issue) => {
      const labels = issue.labels.length > 0 ? ` (${issue.labels.join(", ")})` : "";
      return `#${issue.number} [${issue.state}] ${issue.title}${labels}`;
    })
    .join("\n");
}

function main(): void {
  const { label, state, limit } = parseArgs(process.argv.slice(2));
  console.log(formatIssues(fetchIssues(label, state, limit)));
}

if (isMain(import.meta.url)) {
  runMain(main);
}
