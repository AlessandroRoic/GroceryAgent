---
name: pr-followup
description: "Address review feedback on a pull request."
---

Address the review feedback on the pull request the user provides in context. Never merge.

1. Fetch the PR's unresolved review comments.
2. Classify each finding as blocking or non-blocking, labeling intent with Conventional Comments.
3. Ask which findings to fix. Wait for the response before continuing.
4. Fix the findings the user chose, commit with Conventional Commits, and push.
5. Run the required checks and the independent code review, and confirm everything is correct After, reply to the comments by addressing the commits.
6. Wait for the PR checks to pass. Ask the user before requesting an agent review or challenging a finding, then request it if approved.
7. Once all reviews are done, ask whether to resolve the primary issue. If yes, add `Resolves #NN` in the Merge outcome section of the PR body so GitHub closes it on merge.

The [engineering workflow](../../../docs/engineering/workflow.md) describes the review and merge process.
