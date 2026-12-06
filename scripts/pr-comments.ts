import {
  asBoolean,
  asNumber,
  asNumberOrNull,
  asRecord,
  asString,
  compactBody,
  gh,
  isMain,
  parseFlags,
  truncate,
  pullRequestNumber,
  repoOwnerAndName,
  runMain,
  singleValue,
} from "./lib.ts";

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
  diffHunk: string;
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
    diffHunk: asString(record["diffHunk"]),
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

function compactDiff(diffHunk: string): string {
  const compact = diffHunk.trim();
  if (!compact) {
    return "";
  }
  return truncate(compact, 2000);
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
    const diff = compactDiff(thread.diffHunk);
    const lines = [
      `### ${index + 1}. ${location}${outdated}`,
      `${authorLabel(thread.author, thread.isBot)}${earlier}`,
      compactBody(thread.body),
    ];
    if (diff) {
      lines.push("```diff", diff, "```");
    }
    lines.push(`Thread: ${thread.id}`, `Comment: ${thread.url}`);
    return lines.join("\n");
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
              diffHunk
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

export function parseArgs(argv: readonly string[]): {
  pr: number | null;
  includeIssueComments: boolean;
} {
  const parsed = parseFlags(argv, {
    valueFlags: ["--pr"],
    booleanFlags: ["--include-issue-comments"],
  });
  const prValue = singleValue(parsed, "--pr");
  if (prValue !== null && !/^[1-9][0-9]*$/.test(prValue)) {
    throw new Error("--pr needs a positive pull request number.");
  }
  return {
    pr: prValue === null ? null : Number(prValue),
    includeIssueComments: parsed.flags.has("--include-issue-comments"),
  };
}

function main(): void {
  const { pr, includeIssueComments } = parseArgs(process.argv.slice(2));
  const { owner, repo } = repoOwnerAndName();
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
          diffHunk: (.latest.nodes[0].diffHunk // ""),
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
}

if (isMain(import.meta.url)) {
  runMain(main);
}
