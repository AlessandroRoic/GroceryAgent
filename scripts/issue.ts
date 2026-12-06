import {
  asNumber,
  asRecord,
  asString,
  compactBody,
  fetchStoryPoints,
  gh,
  isMain,
  runMain,
  stripLeadingDoubleDash,
} from "./lib.ts";

export type Issue = {
  number: number;
  title: string;
  state: string;
  author: string;
  url: string;
  labels: string[];
  body: string;
};

export type IssueComment = {
  author: string;
  body: string;
  url: string;
};

export function parseArgs(argv: readonly string[]): {
  issue: number;
  comments: boolean;
} {
  const args = stripLeadingDoubleDash(argv);
  let issue: number | null = null;
  let comments = false;
  for (const arg of args) {
    if (arg === "--comments") {
      comments = true;
    } else if (/^[1-9][0-9]*$/.test(arg)) {
      if (issue !== null) {
        throw new Error("Provide one issue number.");
      }
      issue = Number(arg);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (issue === null) {
    throw new Error("Provide an issue number: pnpm run issue -- 88");
  }
  return { issue, comments };
}

function fetchIssue(
  issue: number,
  includeComments: boolean,
): { issue: Issue; comments: IssueComment[] } {
  const fields = ["number", "title", "state", "author", "url", "labels", "body"];
  if (includeComments) {
    fields.push("comments");
  }
  const record = asRecord(
    JSON.parse(gh(["issue", "view", String(issue), "--json", fields.join(",")])),
  );
  const labels = record["labels"];
  const comments = record["comments"];
  return {
    issue: {
      number: asNumber(record["number"]),
      title: asString(record["title"]),
      state: asString(record["state"]),
      author: asString(asRecord(record["author"])["login"]),
      url: asString(record["url"]),
      labels: Array.isArray(labels) ? labels.map((label) => asString(asRecord(label)["name"])) : [],
      body: asString(record["body"]),
    },
    comments: Array.isArray(comments)
      ? comments.map((comment) => {
          const item = asRecord(comment);
          return {
            author: asString(asRecord(item["author"])["login"]),
            body: asString(item["body"]),
            url: asString(item["url"]),
          };
        })
      : [],
  };
}

export function formatIssue(
  issue: Issue,
  points: string | null,
  comments: readonly IssueComment[],
): string {
  const meta = [`State: ${issue.state}`, `@${issue.author}`];
  if (points) {
    meta.push(`${points} story points`);
  }
  const lines = [
    `#${issue.number} ${issue.title}`,
    meta.join(" · "),
    issue.labels.length > 0 ? `Labels: ${issue.labels.join(", ")}` : "Labels: none",
    `URL: ${issue.url}`,
    "",
    compactBody(issue.body),
  ];
  if (comments.length > 0) {
    lines.push("", `## Comments (${comments.length})`);
    for (const comment of comments) {
      lines.push("", `@${comment.author}`, compactBody(comment.body), `Comment: ${comment.url}`);
    }
  }
  return lines.join("\n");
}

function main(): void {
  const { issue, comments } = parseArgs(process.argv.slice(2));
  const fetched = fetchIssue(issue, comments);
  const points = fetchStoryPoints(issue);
  console.log(formatIssue(fetched.issue, points, fetched.comments));
}

if (isMain(import.meta.url)) {
  runMain(main);
}
