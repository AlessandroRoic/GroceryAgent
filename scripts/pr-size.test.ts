import assert from "node:assert/strict";
import test from "node:test";

import { countFiles, formatSummary, parseLimits, readLimit, storyPointsFromFields } from "./lib.ts";
import { parseArgs, parseIssueFromBranch } from "./pr-size.ts";

await test("parseIssueFromBranch reads the issue number", () => {
  assert.equal(parseIssueFromBranch("feat/88-add-scripts"), 88);
});

await test("parseIssueFromBranch rejects a branch without an issue", () => {
  assert.throws(() => parseIssueFromBranch("main"), /Branch name/);
});

await test("countFiles counts NUL-separated paths", () => {
  assert.equal(countFiles("a.ts\0b.ts\0"), 2);
  assert.equal(countFiles(""), 0);
});

await test("formatSummary matches the CI wording", () => {
  assert.equal(
    formatSummary(24, 30, "3"),
    "24/30 (3 story points) changed files (including docs, generated files, and lockfiles).",
  );
});

await test("parseLimits reads the size map", () => {
  assert.deepEqual(parseLimits({ "1": 10, "3": 30 }), { "1": 10, "3": 30 });
});

await test("readLimit returns the limit for the estimate", () => {
  assert.equal(readLimit({ "1": 10, "3": 30 }, "3"), 30);
});

await test("readLimit rejects an unsupported estimate", () => {
  assert.throws(() => readLimit({ "1": 10 }, "4"), /Story points/);
});

function storyPointsField(name: string): Record<string, unknown> {
  return {
    issue_field_name: "Story points",
    data_type: "single_select",
    single_select_option: { name },
  };
}

await test("storyPointsFromFields reads a paginated response", () => {
  assert.equal(storyPointsFromFields([[storyPointsField("3")]]), "3");
});

await test("storyPointsFromFields reads multiple pages", () => {
  assert.equal(storyPointsFromFields([[storyPointsField("5")], []]), "5");
});

await test("storyPointsFromFields rejects a missing field", () => {
  assert.equal(storyPointsFromFields([[]]), null);
});

await test("storyPointsFromFields rejects duplicate fields", () => {
  assert.equal(storyPointsFromFields([[storyPointsField("3"), storyPointsField("5")]]), null);
});

await test("storyPointsFromFields rejects an unsupported option", () => {
  assert.equal(storyPointsFromFields([[storyPointsField("4")]]), null);
});

await test("storyPointsFromFields ignores other issue fields", () => {
  assert.equal(
    storyPointsFromFields([
      [
        {
          issue_field_name: "Priority",
          data_type: "single_select",
          single_select_option: { name: "Medium" },
        },
        { issue_field_name: "Story points", data_type: "text", value: "3" },
        storyPointsField("3"),
      ],
    ]),
    "3",
  );
});

await test("parseArgs reads --points", () => {
  assert.deepEqual(parseArgs(["--points", "3"]), { points: "3" });
});

await test("parseArgs rejects a missing --points value", () => {
  assert.throws(() => parseArgs(["--points"]), /--points needs a value/);
});

await test("parseArgs rejects an invalid --points value", () => {
  assert.throws(() => parseArgs(["--points", "4"]), /--points must be/);
});

await test("parseArgs rejects an unknown argument", () => {
  assert.throws(() => parseArgs(["--nope"]), /Unknown argument/);
});
