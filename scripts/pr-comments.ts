import { gh, isMain, isRecord, stripLeadingDoubleDash } from "./lib.ts";

export type ReviewThread = {
  id: string;
  path: string;
  line: number | null;
  isResolved: boolean;
  isOutdated: boolean;
  commentsCount: number;
  author: string;
  isBot: boolean;
  body: string;
  url: string;
};

export type IssueComment = {
  author: string;
  isBot: boolean;
  body: string;
  url: string;
};

type PullRequestRef = {
  owner: string;
  repo: string;
  number: number;
};

function asRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error("Expected an object.");
  }
  return value;
}

function asString(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("Expected a string.");
  }
  return value;
}

function asNumber(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Expected a number.");
  }
  return value;
}

function asNumberOrNull(value: unknown): number | null {
  return value === null ? null : asNumber(value);
}

function asBoolean(value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw new Error("Expected a boolean.");
  }
  return value;
}

function parseRecord(line: string): Record<string, unknown> {
  const value: unknown = JSON.parse(line);
  return asRecord(value);
}

export function parseThreadLine(line: string): ReviewThread {
  const record = parseRecord(line);
  return {
    id: asString(record["id"]),
    path: asString(record["path"]),
    line: asNumberOrNull(record["line"]),
    isResolved: asBoolean(record["isResolved"]),
    isOutdated: asBoolean(record["isOutdated"]),
    commentsCount: asNumber(record["commentsCount"]),
    author: asString(record["author"]),
    isBot: asBoolean(record["isBot"]),
    body: asString(record["body"]),
    url: asString(record["url"]),
  };
}

export function parseIssueCommentLine(line: string): IssueComment {
  const record = parseRecord(line);
  return {
    author: asString(record["author"]),
    isBot: asBoolean(record["isBot"]),
    body: asString(record["body"]),
    url: asString(record["url"]),
  };
}

export function filterThreads(threads: readonly ReviewThread[]): ReviewThread[] {
  return threads.filter((thread) => !thread.isResolved);
}

function authorLabel(author: string, isBot: boolean): string {
  return isBot ? `@${author} (bot)` : `@${author}`;
}

function compactBody(body: string): string {
  const compact = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<details>[\s\S]*?<\/details>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!compact) {
    return "(no text)";
  }
  return compact.length > 2000 ? `${compact.slice(0, 2000)}…` : compact;
}

function formatBlocks(header: string, blocks: readonly string[]): string {
  return [header, ...blocks].join("\n\n");
}

export function formatThreads(threads: readonly ReviewThread[]): string {
  if (threads.length === 0) {
    return "No unresolved review threads.";
  }
  const blocks = threads.map((thread, index) => {
    const location = thread.line === null ? thread.path : `${thread.path}:${thread.line}`;
    const outdated = thread.isOutdated ? " (outdated)" : "";
    const earlier =
      thread.commentsCount > 1 ? ` · ${thread.commentsCount - 1} earlier comments` : "";
    return [
      `### ${index + 1}. ${location}${outdated}`,
      `${authorLabel(thread.author, thread.isBot)}${earlier}`,
      compactBody(thread.body),
      `Thread: ${thread.id}`,
      `Comment: ${thread.url}`,
    ].join("\n");
  });
  return formatBlocks(`## Unresolved review threads (${threads.length})`, blocks);
}

export function formatIssueComments(comments: readonly IssueComment[]): string {
  if (comments.length === 0) {
    return "No PR comments.";
  }
  const blocks = comments.map((comment) =>
    [
      authorLabel(comment.author, comment.isBot),
      compactBody(comment.body),
      `Comment: ${comment.url}`,
    ].join("\n"),
  );
  return formatBlocks(`## PR comments (${comments.length})`, blocks);
}

function repoName(): string {
  return gh(["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
}

function pullRequestNumber(): number {
  try {
    const value = gh(["pr", "view", "--json", "number", "--jq", ".number"]);
    const number = Number(value);
    if (Number.isSafeInteger(number) && number > 0) {
      return number;
    }
  } catch {
    // Fall through to the actionable error below.
  }
  throw new Error("No open pull request for the current branch. Pass --pr <number>.");
}

const reviewThreadsQuery = `
query($owner: String!, $repo: String!, $number: Int!, $endCursor: String) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      reviewThreads(first: 100, after: $endCursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          isResolved
          isOutdated
          path
          line
          originalLine
          latest: comments(last: 1) {
            nodes {
              author { login __typename }
              body
              url
            }
          }
          all: comments(first: 1) { totalCount }
        }
      }
    }
  }
}
`;

const issueCommentsQuery = `
query($owner: String!, $repo: String!, $number: Int!, $endCursor: String) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      comments(first: 100, after: $endCursor) {
        pageInfo { hasNextPage endCursor }
        nodes {
          author { login __typename }
          body
          url
        }
      }
    }
  }
}
`;

function graphql(ref: PullRequestRef, query: string, jq: string): string {
  return gh([
    "api",
    "graphql",
    "--paginate",
    "-f",
    `query=${query}`,
    "-f",
    `owner=${ref.owner}`,
    "-f",
    `repo=${ref.repo}`,
    "-F",
    `number=${ref.number}`,
    "--jq",
    jq,
  ]);
}

function parseLines<T>(output: string, parse: (line: string) => T): T[] {
  return output
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parse);
}

function parseArgs(argv: readonly string[]): {
  pr: number | null;
  includeIssueComments: boolean;
} {
  const args = stripLeadingDoubleDash(argv);
  let pr: number | null = null;
  let includeIssueComments = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--include-issue-comments") {
      includeIssueComments = true;
    } else if (arg === "--pr") {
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
  return { pr, includeIssueComments };
}

function main(): void {
  try {
    const { pr, includeIssueComments } = parseArgs(process.argv.slice(2));
    const [owner, repo] = repoName().split("/");
    if (!owner || !repo) {
      throw new Error("Could not read the repository name.");
    }
    const ref: PullRequestRef = {
      owner,
      repo,
      number: pr ?? pullRequestNumber(),
    };
    const threadLines = graphql(
      ref,
      reviewThreadsQuery,
      `.data.repository.pullRequest.reviewThreads.nodes[]
        | {
            id,
            path,
            line: (.line // .originalLine),
            isResolved,
            isOutdated,
            commentsCount: .all.totalCount,
            author: (.latest.nodes[0].author.login // "ghost"),
            isBot: (.latest.nodes[0].author.__typename == "Bot"),
            body: .latest.nodes[0].body,
            url: .latest.nodes[0].url
          }`,
    );
    const threads = filterThreads(parseLines(threadLines, parseThreadLine));
    console.log(formatThreads(threads));
    if (includeIssueComments) {
      const commentLines = graphql(
        ref,
        issueCommentsQuery,
        `.data.repository.pullRequest.comments.nodes[]
          | {
              author: (.author.login // "ghost"),
              isBot: (.author.__typename == "Bot"),
              body,
              url
            }`,
      );
      console.log("");
      console.log(formatIssueComments(parseLines(commentLines, parseIssueCommentLine)));
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (isMain(import.meta.url)) {
  main();
}
