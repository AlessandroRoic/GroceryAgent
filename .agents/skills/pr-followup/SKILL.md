---
name: pr-followup
description: "Address review feedback on a GroceryAgent pull request."
disable-model-invocation: true
---

Address the review feedback on the pull request the user provides. Never merge.

1. Fetch the PR and every review comment: the maintainer's, cubic's, and other agents'.
2. Classify each finding as blocking or non-blocking, labeling intent with Conventional Comments.
3. Fix the blocking findings and commit with Conventional Commits.
4. Record remaining non-blocking feedback in the PR.
5. Push, re-run the required checks, and reply in each resolved thread.
6. Ask the maintainer before requesting a cubic review or challenging a finding. After pushing fixes, `@cubic-dev-ai incremental review` reviews only the new changes.

The [engineering workflow](../../docs/engineering/workflow.md) describes the review and merge process.
