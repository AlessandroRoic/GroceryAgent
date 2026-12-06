import { readFileSync } from "node:fs";

import { asRecord, asString, gh, isMain, parseFlags, runMain, singleValue } from "./lib.ts";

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
  const parsed = parseFlags(argv, { valueFlags: ["--body", "--body-file"] });
  const [threadId, ...extra] = parsed.positionals;
  if (!threadId) {
    throw new Error("Provide a review thread id.");
  }
  if (extra.length > 0) {
    throw new Error(`Unknown argument: ${extra[0]}`);
  }
  const body = singleValue(parsed, "--body");
  const bodyFile = singleValue(parsed, "--body-file");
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
