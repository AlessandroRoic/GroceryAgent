# Contribution Workflow

This guide documents how contributors (human or AI) should interact with the GroceryAgent repository: issues, branches, PRs, reviews, and merges.

## Principles

- **One issue = one branch = one PR (or a series)** — Keep scope tight.
- **Document decisions** — Use ADRs for architecture, GLOSSARY.md for vocabulary.
- **Verify before proposing** — Run all checks locally before pushing.
- **Maintainer merges** — The maintainer reviews and merges manually after checks pass.

## Issue → Branch → PR Flow

### 1. Start from an issue

```bash
# Verify repo
gh repo view --json nameWithOwner
# Expected: AlessandroRoic/GroceryAgent

# Read the issue
gh issue view <number> --json number,title,body,labels,comments
```

### 2. Create a branch

```bash
# From latest default branch
git fetch origin
git checkout -b <type>/<issue-number>-<short-kebab-slug> origin/main

# Types: feat, fix, docs, refactor, test, chore
# Example: feat/42-recipe-sharing
```

### 3. Implement the work

Follow the [engineering workflow](../engineering/workflow.md) and applicable standards:

- [Coding standards](../engineering/coding-standards.md)
- [Frontend guide](../engineering/frontend.md)
- [Backend guide](../engineering/backend.md)
- [Database guide](../engineering/database.md)
- [API contracts](../engineering/contracts.md)

### 4. Run checks locally

```bash
# Pre-commit runs these automatically on commit
npm run lint
npm run typecheck
npm run build
npm run test
npm run test:browser
```

All must pass before pushing.

### 5. Create the PR

```bash
git push -u origin <branch-name>
gh pr create --draft --fill
```

Fill in the [PR template](../../.github/pull_request_template.md) completely:

- Primary issue number (with Story points set)
- Summary (2 lines max)
- What changed and why
- Evidence (before/after screenshots or test output)
- Verification checklist
- Merge assessment (Story points, auto-merge eligibility, trial requirement, rollback plan)

### 6. Request reviews

When checks pass and draft is ready:

```bash
gh pr ready
```

Request reviews:

- **Independent review**: Check diff against issue + standards (use `@code-review` skill if available)
- **Hosted review**: `@cubic-dev-ai review this PR` (optional, free tier)
- **Maintainer review**: Manual

### 7. Address feedback

- Fix blocking findings
- Record non-blocking feedback in PR
- Re-run checks and review after substantive fixes
- Mark PR ready when review is clear of blockers

## Review Process

### Independent review

Run on every PR, including fixes and docs:

1. Diff vs. linked issue (scope match)
2. Engineering standards (file placement, naming, contract ownership)
3. Conventional Comments format
4. Blocking vs. non-blocking classification

### Hosted review (cubic / CodeRabbit)

```bash
# Enable cubic GitHub App on GroceryAgent (free public-repo plan)
# Config in cubic.yaml (read from default branch)

# Trigger:
@cubic-dev-ai review this PR          # Full review
@cubic-dev-ai incremental review      # Only new changes

# Challenge a finding:
@cubic-dev-ai <explanation in thread>
```

### Conventional Comments

Use in all reviews:

| Label        | Meaning                          |
| ------------ | -------------------------------- |
| `issue`      | Something is broken or incorrect |
| `suggestion` | Improvement, not required        |
| `question`   | Clarification needed             |
| `nitpick`    | Minor style/preference           |

Mark as `blocking` or `non-blocking`.

## PR Template Sections

### Evidence

| Tier   | Example                      |
| ------ | ---------------------------- |
| S-tier | Screenshots (visual changes) |
| A-tier | Test results, console output |
| B-tier | Manual verification steps    |

### Merge Assessment

Based on the linked issue's **Story points**:

| Story points | Auto-merge eligible      | Maintainer trial                          |
| ------------ | ------------------------ | ----------------------------------------- |
| 1-2          | Yes (if all checks pass) | No                                        |
| 3-5          | No                       | Yes (for new/changed household workflows) |

**Rollback plan:**

- **Two-way door**: Cheap to roll back (revert commit)
- **One-way door**: Destructive, hard to reverse (data migration, schema change, external API)

## Branch Naming

| Type     | Prefix      | Example                     |
| -------- | ----------- | --------------------------- |
| Feature  | `feat/`     | `feat/42-recipe-sharing`    |
| Fix      | `fix/`      | `fix/15-inventory-sync`     |
| Docs     | `docs/`     | `docs/81-agent-workflows`   |
| Refactor | `refactor/` | `refactor/23-service-layer` |
| Test     | `test/`     | `test/7-component-coverage` |
| Chore    | `chore/`    | `chore/9-deps-update`       |

## Commit Messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short description>

# Examples
feat(api): add health endpoint
fix(ui): prevent double-submit on slow network
docs: clarify local setup
refactor(db): extract query builders
test: add integration tests for receipt parsing
chore: update dependencies
```

Breaking change: `feat(api)!: remove deprecated endpoint` or `BREAKING CHANGE:` footer.

## File Limits (PR Size)

| Story points | Max changed files |
| ------------ | ----------------- |
| 1            | 10                |
| 2            | 20                |
| 3            | 30                |
| 5            | 50                |

CI blocks PRs exceeding the limit. Options:

- Split the work
- Update Story points with maintainer agreement
- Size exception: `/approve-pr-size <head SHA>` in PR comment

## Common Pitfalls

| Pitfall         | Prevention                                        |
| --------------- | ------------------------------------------------- |
| PR too large    | Check Story points early; split if needed         |
| No evidence     | Run tests; capture before/after                   |
| Secrets in code | Use `.env.example`; real secrets outside checkout |
| Skipping checks | Pre-commit hook blocks; CI requires all           |

## Quick Reference Commands

```bash
# Issue ops
gh issue view <n> --json number,title,body,labels,comments
gh issue create --title "..." --body-file <path>
gh issue edit <n> --add-label "ready-for-agent"

# Branch/PR
git checkout -b feat/42-short-slug origin/main
gh pr create --draft --fill
gh pr ready
gh pr view --json number,title,body,reviews,statusCheckRollup

# Reviews
gh pr review <n> --comment --body-file <path>
gh pr review <n> --approve

# Checks
npm run lint && npm run typecheck && npm run build && npm run test
```
