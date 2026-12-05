---
name: pr-followup
description: "Address review feedback on a pull request."
---

Address the review feedback on the pull request the user provides in context. Never merge.

1. Run `pnpm run pr-comments` to fetch the PR's unresolved review threads.
2. Classify each finding as blocking or non-blocking, labeling intent with Conventional Comments.
3. Ask which findings to fix. Wait for the response before continuing.
4. Fix the findings the user chose, run `pnpm run check:commit -- "<message>"`, commit with Conventional Commits, and push.
5. Run `pnpm run check:quiet` and the independent code review, and confirm everything is correct. Reply to each addressed thread with the commit.
6. Resolve each review thread you addressed.
7. Wait for the PR checks to pass. Ask the user before requesting an agent review or challenging a finding, then request it if approved.
8. Once all reviews are done, ask whether to resolve the primary issue. If yes, add `Resolves #NN` in the Merge outcome section of the PR body so GitHub closes it on merge.

The [engineering workflow](../../../docs/engineering/workflow.md) describes the review and merge process.
