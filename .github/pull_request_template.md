## Primary issue

#NN

<!-- Replace #NN with one primary issue number. Verify its Story points field is set on GitHub so CI can determine the file limit. Add a closing reference only when this PR completes the issue, including any required maintainer trial. -->

## Summary

<!-- Explain what changed in plain language. Use at most two short lines. -->

## What changed and why

<!-- Describe the changes in more detail and explain why they were needed. -->

## Evidence

<!-- Concrete evidence that the change works. Show before and after. -->

**Before:** <!-- screenshot / failing test output / current behavior -->

**After:** <!-- screenshot / passing test output / new behavior -->

<!-- Evidence tiers:
- S-tier: Screenshots (visual changes)
- A-tier: Test results, console output
- B-tier: Manual verification steps -->

## Verification

<!-- List the checks run and their results. Mention gaps the maintainer needs to know about. -->

- [ ] Formatting, linting, TypeScript strict checks pass
- [ ] Unit tests pass
- [ ] Component tests pass
- [ ] API/SQLite integration tests pass
- [ ] Browser tests pass (if UI changed)
- [ ] Build succeeds
- [ ] PR size check passes (file count within Story points limit)

## Merge assessment

<!-- Based on the linked issue's Story points, determine merge readiness. -->

**Story points:** <!-- 1, 2, 3, or 5 (from primary issue) -->

**Auto-merge eligible:** <!-- yes/no - 1-2 points with all checks passing and no maintainer trial needed -->

**Maintainer trial required:** <!-- yes/no - required for new/changed household workflows per workflow.md -->

**Rollback plan:** <!-- How to revert if issues arise. Two-way door = revert commit. One-way door = data migration, schema change, external API. -->

---

<!-- Optional sections below. Move out of comment and fill in if helpful. -->

## Reviewer focus

<!-- Point to a behavior, file, or trade-off worth a closer look. For visible changes, attach a screenshot or recording. Include phone-width or keyboard details where relevant. -->

## Risk and rollback

<!-- Describe any migration, compatibility, or data risk. Explain how to recover and whether reverting the code leaves stored changes in place. -->
