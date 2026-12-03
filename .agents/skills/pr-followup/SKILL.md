---
name: pr-followup
description: "Address review feedback on a GroceryAgent pull request."
disable-model-invocation: true
---

Address the review feedback on the pull request the user provides. Never merge.

1. Fetch the PR and every review comment: the maintainer's, cubic's, and other agents'.
2. Classify each finding as blocking or non-blocking, labeling intent with Conventional Comments.
3. Ask user which issues they want to proceed. Wait for response before continuing.
4. Fix the blocking findings and commit with Conventional Commits.
5. Record remaining non-blocking feedback in the PR.
6. Push, re-run the required checks, and reply in each resolved thread.
7. Ask the maintainer before requesting a cubic review or challenging a finding. After pushing fixes, `@cubic-dev-ai incremental review` reviews only the new changes.

The [engineering workflow](../../docs/engineering/workflow.md) describes the review and merge process.
