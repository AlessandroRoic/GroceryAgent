# Agent scripts

Deterministic commands for repeated workflow steps. Run these instead of restating the rule. Each script prints a short result and exits non-zero on failure.

| Command                                                           | Purpose                                                                             | Runs in      |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------ |
| `pnpm run branch-name -- <type> <issue>`                          | Create `<type>/<issue>-<slug>` from the issue title. `--no-create` prints the name. | Local        |
| `pnpm run check:commit -- "<message>"`                            | Validate a Conventional Commit message. `--last` checks `HEAD`.                     | Local        |
| `pnpm run check:fast`                                             | Run the pre-commit steps with quiet output.                                         | Local        |
| `pnpm run check:names`                                            | Enforce file names with `ls-lint`.                                                  | Local and CI |
| `pnpm run check:quiet [--only <step>]... [--all]`                 | Run the check steps with one line each and failing output only.                     | Local        |
| `pnpm run pr-comments [--pr <number>] [--include-issue-comments]` | List unresolved inline review threads with the changed lines and latest comment.    | Local        |
| `pnpm run pr-size [--points <n>]`                                 | Compare the branch diff with the issue's Story points limit.                        | Local        |
| `pnpm run test:changed`                                           | Run frontend tests affected by the current diff.                                    | Local        |

## Branch names

`pnpm run branch-name -- feat 88` fetches `origin` and creates `feat/88-<slug>` from the remote default branch. If the local branch exists, it switches to it; if `origin/<branch>` exists, it checks out and tracks that branch. Use `--no-create` to print the name only. The slug is lowercase, hyphen-separated, and truncated to 50 characters, ending at the last hyphen when one fits.

## Commit messages

`pnpm run check:commit -- "feat(api): add health endpoint"` runs the same commitlint preset as the commit-msg hook and CI. `--last` checks the current `HEAD` message.

## PR comments

`pnpm run pr-comments` infers the PR from the current branch. It prints unresolved inline review threads with the changed diff hunk, the latest comment, the thread ID, and the comment URL. Outdated threads are marked. Add `--include-issue-comments` for the general PR conversation. HTML comments and `<details>` blocks are stripped to keep the output small. Use the thread ID to reply and resolve the thread after addressing it.

## Checks

`pnpm run check:quiet` runs the steps in the `check` script from `package.json`. It stops at the first failure and prints the last 50 lines of that step. Use `--all` to continue after a failure and `--only <step>` to run selected steps, separating them with commas or repeating the flag; the step names are `format:check`, `check:names`, `lint`, `typecheck`, `test`, `build`, and `test:browser`. `pnpm run check` remains the full command for CI and humans. `pnpm run check:fast` runs `format:check`, `check:names`, `lint`, and `typecheck` for the pre-commit hook; the pre-push hook runs the full suite.

TypeScript checks use the incremental cache from `tsconfig.json`. `pnpm run test:changed` runs only the frontend tests affected by the diff against `origin/master`; fetch first.

## File names

`pnpm run check:names` runs `ls-lint` with the rules in `.ls-lint.yml`. The rules cover components, composables, modules, tests, scripts, docs, workflows, and config files. The check runs on the whole repository and is fast because it reads names only.

## PR size

`pnpm run pr-size` reads the issue number from the branch name, fetches the Story points field with `gh api`, and compares the diff against `origin/master`. Use `--points <n>` to override the estimate. CI runs its own size job with the same limits and also enforces the PR template and branch name.

See [external references](../references.md) for the tools and documentation these scripts rely on.
