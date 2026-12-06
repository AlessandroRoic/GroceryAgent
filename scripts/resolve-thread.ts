import { asBoolean, asRecord, gh, isMain, runMain, stripLeadingDoubleDash } from "./lib.ts";

const resolveMutation = `
mutation($threadId: ID!) {
  resolveReviewThread(input: { threadId: $threadId }) {
    thread { isResolved }
  }
}
`;

export function parseArgs(argv: readonly string[]): { threadId: string } {
  const args = stripLeadingDoubleDash(argv);
  if (args.length !== 1 || !args[0]) {
    throw new Error("Provide one review thread id.");
  }
  return { threadId: args[0] };
}

function main(): void {
  const { threadId } = parseArgs(process.argv.slice(2));
  const output = gh([
    "api",
    "graphql",
    "-f",
    `query=${resolveMutation}`,
    "-f",
    `threadId=${threadId}`,
  ]);
  const record = asRecord(JSON.parse(output));
  const data = asRecord(record["data"]);
  const resolved = asRecord(data["resolveReviewThread"]);
  const thread = asRecord(resolved["thread"]);
  if (!asBoolean(thread["isResolved"])) {
    throw new Error(`Could not resolve ${threadId}.`);
  }
  console.log(`Resolved ${threadId}.`);
}

if (isMain(import.meta.url)) {
  runMain(main);
}
