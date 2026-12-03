---
name: implement-project
description: "Implement a GroceryAgent issue following the repository workflow."
disable-model-invocation: true
---

Implement the GroceryAgent issue the user provides, end to end.

1. Fetch the issue and state its title. Read its Story points field to get the PR file limit.
2. Create the branch `<type>/<issue-number>-<short-kebab-case-slug>` from the latest remote default branch. Resume the existing branch when continuing the same issue.
3. Call the Skill tool with "tdd" where possible, at pre-agreed seams.
4. Run typechecking regularly, single test files regularly, and the full test suite once at the end.
5. Commit with Conventional Commits.
6. Call the Skill tool with "code-review" and commit the fixes.
7. Push and open a draft PR with the template filled in: Primary issue, Summary, What changed and why, and every Verification box ticked.
8. Stop there. Do not mark the PR ready and do not merge. If the user asked for follow-up, call the Skill tool with "pr-followup".

The [engineering workflow](../../../docs/engineering/workflow.md) is the source of truth for every rule above. Read it when a step is unclear or contested.
