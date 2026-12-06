import { readFileSync } from "node:fs";

import { asRecord, asString, gh, isMain, runMain, stripLeadingDoubleDash } from "./lib.ts";

export type ReplyInput = {
  threadId: string;
  body: string | null;
  bodyFile: string | null;
};

const replyMutation = `
mutation($threadId: ID!, $body: String!) {
  addPullRequestReviewThreadReply(input: { pullRequestReviewThreadId: $threadId, body: $body }) {
    comment { url }
  }
}
`;

export function parseArgs(argv: readonly string[]): ReplyInput {
  const args = stripLeadingDoubleDash(argv);
  let threadId: string | null = null;
  let body: string | null = null;
  let bodyFile: string | null = null;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === undefined) {
      continue;
    }
    if (arg === "--body") {
      const value = args[index + 1];
      if (!value) {
        throw new Error("--body needs text.");
      }
      body = value;
      index += 1;
    } else if (arg === "--body-file") {
      const value = args[index + 1];
      if (!value) {
        throw new Error("--body-file needs a path.");
      }
      bodyFile = value;
      index += 1;
    } else if (threadId === null) {
      threadId = arg;
    } else {
      throw new Error(`Unknown argument: ${arg ?? ""}`);
    }
  }
  if (!threadId) {
    throw new Error("Provide a review thread id.");
  }
  if (body === null && bodyFile === null) {
    throw new Error("Provide --body or --body-file.");
  }
  if (body !== null && bodyFile !== null) {
    throw new Error("Use either --body or --body-file.");
  }
  return { threadId, body, bodyFile };
}

export function resolveBody(input: ReplyInput): string {
  if (input.body !== null) {
    return input.body;
  }
  if (input.bodyFile !== null) {
    return readFileSync(input.bodyFile, "utf8");
  }
  throw new Error("Provide --body or --body-file.");
}

function main(): void {
  const input = parseArgs(process.argv.slice(2));
  const body = resolveBody(input);
  const output = gh([
    "api",
    "graphql",
    "-f",
    `query=${replyMutation}`,
    "-f",
    `threadId=${input.threadId}`,
    "-f",
    `body=${body}`,
  ]);
  const record = asRecord(JSON.parse(output));
  const data = asRecord(record["data"]);
  const reply = asRecord(data["addPullRequestReviewThreadReply"]);
  const comment = asRecord(reply["comment"]);
  console.log(`Replied: ${asString(comment["url"])}`);
}

if (isMain(import.meta.url)) {
  runMain(main);
}
