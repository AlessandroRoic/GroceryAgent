# Agent Workflows

This guide documents how AI agents should interact with the GroceryAgent repository workflows: issues, branches, PRs, reviews, and merges.

## Principles

- **Agents don't merge** — The maintainer merges manually after review.
- **Agents propose, maintainer decides** — Agents create PRs, run checks, request reviews; maintainer approves.
- **One issue = one branch = one PR (or a series)** — Keep scope tight.
- **Document decisions** — Use ADRs for architecture, GLOSSARY.md for vocabulary.
- **Verify before proposing** — Run all checks locally before pushing.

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
# Example: feat/81-agent-workflows-docs
```

### 3. Implement the work

Follow the [engineering workflow](../engineering/workflow.md) and applicable standards:

- [Coding standards](../engineering/coding-standards.md)
- [Frontend guide](../engineering/frontend.md)
- [Backend guide](../engineering/backend.md)
- [Database guide](../engineering/database.md)
- [API contracts](../engineering/contracts.md)

Use skills for structured work:

- `@implement` — Implement from spec/tickets (uses TDD)
- `@tdd` — Test-driven development
- `@codebase-design` — Design deep modules
- `@domain-modeling` — Update GLOSSARY.md or ADRs

### 4. Run checks locally

```bash
# Pre-commit runs these automatically on commit
npm run lint
npm run typecheck
npm run build
npm run test
npm run test:component
npm run test:integration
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
- Visual summary (pseudocode, call tree, component tree, file tree, Mermaid, or diff)
- Evidence (before/after screenshots or test output)
- Verification checklist
- Merge Danger (Door + Blast Radius)
- Agent review summary

### 6. Request reviews

When checks pass and draft is ready:

```bash
gh pr ready
```

Request reviews:

- **Independent agent review**: `@code-review` skill (checks diff against issue + standards)
- **Hosted review**: `@cubic-dev-ai review this PR` (optional, free tier)
- **Maintainer review**: Manual

### 7. Address feedback

- Fix blocking findings
- Record non-blocking feedback in PR
- Re-run checks and agent review after substantive fixes
- Mark PR ready when review is clear of blockers

## Agent Review Process

### Independent agent review (`@code-review`)

Run on every PR, including fixes and docs:

```bash
# The skill checks:
# 1. Diff vs. linked issue (scope match)
# 2. Engineering standards (file placement, naming, contract ownership)
# 3. Conventional Comments format
# 4. Blocking vs. non-blocking classification
```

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

Use in all reviews (human and agent):

| Label        | Meaning                          |
| ------------ | -------------------------------- |
| `issue`      | Something is broken or incorrect |
| `suggestion` | Improvement, not required        |
| `question`   | Clarification needed             |
| `nitpick`    | Minor style/preference           |

Mark as `blocking` or `non-blocking`.

## PR Template Sections Explained

### Visual Summary

Pick **one** that makes the key point clear:

| Type           | Use when                            |
| -------------- | ----------------------------------- |
| Pseudocode     | Logic/algorithm change              |
| Call tree      | Runtime control flow change         |
| Component tree | UI structure change                 |
| File tree      | File responsibility/layout change   |
| Mermaid        | Component interaction/data flow     |
| Diff           | Point is what changes, shape exists |

### Evidence

| Tier   | Example                      |
| ------ | ---------------------------- |
| S-tier | Screenshots (visual changes) |
| A-tier | Test results, console output |
| B-tier | Manual verification steps    |

### Merge Danger

| Door      | Meaning                                                                    |
| --------- | -------------------------------------------------------------------------- |
| `two-way` | Cheap to roll back (revert commit)                                         |
| `one-way` | Destructive, hard to reverse (data migration, schema change, external API) |

| Blast Radius | Example                                    |
| ------------ | ------------------------------------------ |
| `local`      | Single component/module                    |
| `feature`    | Entire feature area                        |
| `system`     | Cross-cutting (auth, DB schema, contracts) |
| `external`   | Consumers, mobile, third-party             |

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

## Skills Reference

| Skill             | Purpose                           | When to use         |
| ----------------- | --------------------------------- | ------------------- |
| `implement`       | Implement from spec/tickets (TDD) | New feature/fix     |
| `tdd`             | Test-driven development           | Any code change     |
| `code-review`     | Independent review                | Every PR            |
| `codebase-design` | Design deep modules               | New module/seam     |
| `domain-modeling` | Update GLOSSARY/ADRs              | New terms/decisions |
| `pr`              | Write PR body                     | Creating PR         |
| `grilling`        | Stress-test a plan                | Before implementing |
| `prototype`       | Throwaway prototype               | Design exploration  |
| `diagnosing-bugs` | Debug hard issues                 | Regression/failure  |
| `research`        | Investigate against sources       | Unknown territory   |
| `model-router`    | Pick best OpenRouter model        | Any task            |

## Common Pitfalls

| Pitfall                | Prevention                                        |
| ---------------------- | ------------------------------------------------- |
| PR too large           | Check Story points early; split if needed         |
| Missing visual summary | Use PR template; pick one diagram type            |
| No evidence            | Run tests; capture before/after                   |
| Agent merges           | Never merge; leave to maintainer                  |
| Secrets in code        | Use `.env.example`; real secrets outside checkout |
| Skipping checks        | Pre-commit hook blocks; CI requires all           |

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
