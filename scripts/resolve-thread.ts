import { asBoolean, asRecord, gh, isMain, parseFlags, runMain } from "./lib.ts";

const resolveMutation = `
mutation($threadId: ID!) {
  resolveReviewThread(input: { threadId: $threadId }) {
    thread { isResolved }
  }
}
`;

export function parseArgs(argv: readonly string[]): { threadId: string } {
  const parsed = parseFlags(argv);
  if (parsed.positionals.length !== 1 || !parsed.positionals[0]) {
    throw new Error("Provide one review thread id.");
  }
  return { threadId: parsed.positionals[0] };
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
