## Primary issue

#NN

<!-- Replace #NN with one primary issue number. Verify its Story points field is set on GitHub so CI can determine the file limit. Add a closing reference only when this PR completes the issue, including any required maintainer trial. -->

## Summary

<!-- Explain what changed in plain language. Use at most two short lines. -->

## What changed and why

<!-- Describe the changes in more detail and explain why they were needed. -->

## Visual summary

<!-- Pick the smallest view that makes the key point clear. Use domain language from GLOSSARY.md. -->

<!-- Logic/algorithm as pseudocode: -->
<!--
```text
on(save)
  if content is unchanged
    return cached result
  write new content
  return fresh result
```
-->

<!-- Runtime control flow as call tree: -->
<!--
```text
submitForm
  createSession
    persistPrompt
    launchAgent
  navigateToSession
```
-->

<!-- UI structure as component tree: -->
<!--
```text
<SessionPage> (apps/example/src/routes/session.tsx)
  useSessionEvents()
  <SessionToolbar>
    <RunSkillButton> (packages/ui)
```
-->

<!-- File responsibility as shallow file tree: -->
<!--
```text
src/
├── commands/       # parses user actions
├── sessions/       # owns session state
└── transport/      # sends API requests
```
-->

<!-- Component interaction with Mermaid: -->
<!--
```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Daemon
    User->>UI: choose command
    UI->>Daemon: send expanded prompt
    Daemon-->>UI: stream result

````
-->

<!-- Diff when the point is what changes: -->
<!--
```diff
 <SessionPage>
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />
   <SessionTimeline>
+    <SkillResultCard />
````

-->

## Evidence

<!-- Concrete evidence that the change works. Show before and after. -->

<!-- Screenshots (S-tier) - when environment supports it and change is visual -->
<!--
**Before:** <screenshot>
**After:** <screenshot>
-->

<!-- Execution-based evidence (A-tier) - test results, console output -->
<!--
**Before:** <failing test run>
**After:** <passing test run>
-->

## Verification

<!-- List the checks run and their results. Mention gaps the maintainer needs to know about. -->

- [ ] Formatting, linting, TypeScript strict checks pass
- [ ] Unit tests pass
- [ ] Component tests pass
- [ ] API/SQLite integration tests pass
- [ ] Browser tests pass (if UI changed)
- [ ] Build succeeds
- [ ] PR size check passes (file count within Story points limit)

## Merge Danger

**Door:** <one-way or two-way>

<!-- You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors. -->

<optional: description>

**Blast Radius:** <one-word description>

<!-- The blast radius is the potential impact or scope of the changes. Consider all possibilities: layout shift, breakages for consumers, mobile responsiveness, data migrations, etc. -->

<optional: potential ramifications of merge>

## Agent review

<!-- Summarize the independent review of the latest substantive changes, fixes made, and remaining non-blocking feedback. Link the findings when available. -->

---

<!-- Add any sections below that help the maintainer review this PR. Move them out of this comment and fill them in. -->

## Reviewer focus

<!-- Point to a behavior, file, or trade-off worth a closer look. For visible changes, attach a screenshot or recording when it helps. Include phone-width or keyboard details where relevant. -->

## Maintainer trial

<!-- Link the agreed scenario. Record whether the trial is pending or accepted. -->

1. State the starting data and the first action.
2. Describe the next action and what to verify.

## Risk and rollback

<!-- Describe any migration, compatibility, or data risk. Explain how to recover and whether reverting the code leaves stored changes in place. -->
