import {
  asNumber,
  asRecord,
  asString,
  gh,
  isMain,
  runMain,
  stripLeadingDoubleDash,
} from "./lib.ts";

export type IssueSummary = { number: number; title: string; state: string; labels: string[] };

export function parseArgs(argv: readonly string[]): {
  label: string | null;
  state: string;
  limit: number;
} {
  const args = stripLeadingDoubleDash(argv);
  let label: string | null = null;
  let state = "open";
  let limit = 20;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--label") {
      const value = args[index + 1];
      if (!value) {
        throw new Error("--label needs a label name.");
      }
      label = value;
      index += 1;
    } else if (arg === "--state") {
      const value = args[index + 1];
      if (!value || !["open", "closed", "all"].includes(value)) {
        throw new Error("--state must be open, closed, or all.");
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
  return { label, state, limit };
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
