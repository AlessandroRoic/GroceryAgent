import {
  asNumber,
  asRecord,
  asString,
  currentBranch,
  gh,
  isMain,
  lastLines,
  runMain,
  stripLeadingDoubleDash,
} from "./lib.ts";

export type JobStep = { name: string; conclusion: string | null };
export type Job = { name: string; conclusion: string | null; steps: JobStep[] };
export type Run = {
  workflow: string;
  status: string;
  conclusion: string | null;
  url: string;
  jobs: Job[];
};

export function parseArgs(argv: readonly string[]): {
  run: number | null;
  tail: number;
} {
  const args = stripLeadingDoubleDash(argv);
  let run: number | null = null;
  let tail = 30;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--run") {
      const value = args[index + 1];
      if (!value || !/^[1-9][0-9]*$/.test(value)) {
        throw new Error("--run needs a positive run id.");
      }
      run = Number(value);
      index += 1;
    } else if (arg === "--tail") {
      const value = args[index + 1];
      if (!value || !/^[1-9][0-9]*$/.test(value)) {
        throw new Error("--tail needs a positive line count.");
      }
      tail = Number(value);
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg ?? ""}`);
    }
  }
  return { run, tail };
}

function parseStep(value: unknown): JobStep {
  const record = asRecord(value);
  return {
    name: asString(record["name"]),
    conclusion: record["conclusion"] === null ? null : asString(record["conclusion"]),
  };
}

function parseJob(value: unknown): Job {
  const record = asRecord(value);
  const steps = record["steps"];
  return {
    name: asString(record["name"]),
    conclusion: record["conclusion"] === null ? null : asString(record["conclusion"]),
    steps: Array.isArray(steps) ? steps.map(parseStep) : [],
  };
}

function latestRun(branch: string): number {
  const parsed: unknown = JSON.parse(
    gh(["run", "list", "--branch", branch, "--limit", "1", "--json", "databaseId"]),
  );
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error(`No workflow runs for ${branch}.`);
  }
  return asNumber(asRecord(parsed[0])["databaseId"]);
}

function fetchRun(run: number): Run {
  const record = asRecord(
    JSON.parse(
      gh(["run", "view", String(run), "--json", "workflowName,status,conclusion,url,jobs"]),
    ),
  );
  const jobs = record["jobs"];
  return {
    workflow: asString(record["workflowName"]),
    status: asString(record["status"]),
    conclusion: record["conclusion"] === null ? null : asString(record["conclusion"]),
    url: asString(record["url"]),
    jobs: Array.isArray(jobs) ? jobs.map(parseJob) : [],
  };
}

const failureConclusions = new Set(["failure", "cancelled", "timed_out", "action_required"]);

function isFailure(conclusion: string | null): boolean {
  return conclusion !== null && failureConclusions.has(conclusion);
}

export function formatRun(run: Run): string {
  const failed = run.jobs.filter((job) => isFailure(job.conclusion));
  const lines = [
    `${run.workflow}: ${run.status}${run.conclusion ? ` (${run.conclusion})` : ""}`,
    `URL: ${run.url}`,
  ];
  if (failed.length === 0) {
    lines.push("No failed jobs.");
    return lines.join("\n");
  }
  lines.push(`Failed jobs (${failed.length}):`);
  for (const job of failed) {
    lines.push(`- ${job.name}`);
    for (const step of job.steps.filter((item) => isFailure(item.conclusion))) {
      lines.push(`  - ${step.name}`);
    }
  }
  return lines.join("\n");
}

export function parseLogLine(line: string): { job: string; step: string; message: string } | null {
  const first = line.indexOf("\t");
  if (first === -1) {
    return null;
  }
  const second = line.indexOf("\t", first + 1);
  if (second === -1) {
    return null;
  }
  return {
    job: line.slice(0, first),
    step: line.slice(first + 1, second),
    message: line.slice(second + 1),
  };
}

export function formatLogs(log: string, tail: number): string {
  const groups = new Map<string, string[]>();
  for (const line of log.split("\n")) {
    const parsed = parseLogLine(line);
    if (!parsed) {
      continue;
    }
    const key = `${parsed.job} / ${parsed.step}`;
    const messages = groups.get(key) ?? [];
    messages.push(parsed.message);
    groups.set(key, messages);
  }
  const blocks: string[] = [];
  for (const [key, messages] of groups) {
    blocks.push(`### ${key}`, lastLines(messages.join("\n"), tail));
  }
  return blocks.join("\n\n");
}

function main(): void {
  const { run, tail } = parseArgs(process.argv.slice(2));
  const id = run ?? latestRun(currentBranch());
  const info = fetchRun(id);
  console.log(formatRun(info));
  if (info.jobs.some((job) => isFailure(job.conclusion))) {
    try {
      const log = gh(["run", "view", String(id), "--log-failed"]);
      const formatted = formatLogs(log, tail);
      if (formatted) {
        console.log("");
        console.log(formatted);
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
    }
  }
}

if (isMain(import.meta.url)) {
  runMain(main);
}
