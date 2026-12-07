---
name: migrate-verified
description: >
  Assess SuiteCRM operating-environment portability and coordinate a bounded
  migration with source/target mapping, explicit decisions and same-snapshot
  acceptance evidence. Use for Linux-to-Windows migration assessments,
  migration continuations, or migration evidence handoffs in this repository.
user-invocable: true
disable-model-invocation: true
version: 1.0.0
---

# Verified migration

## Establish the execution contract

1. Read applicable `AGENTS.md` files, repository status, remotes and lockfiles.
   Record the starting SHA, branch, dirty state and each active owner's worktree.
2. Read [the SuiteCRM adapter](references/suitecrm.md) and the target profile at
   `migration/targets/windows-apache.example.json`. Treat the latter as an
   unapproved example; copy and adapt it before a real run.
3. Confirm the application owner, target OS/edition, runtime versions, critical
   flows, data scope, publication destination, allowed edits and acceptance owner.
   Ask only for missing decisions that block dependent work.
4. Inspect existing `.factory/skills/migrate/`, `tools/migrate-deps/`, runtime
   scripts and migration findings if present. Reuse verified assets; their
   existence in historical notes does not mean they exist in this checkout.

## Assess and plan

5. Map declared and locked dependencies to real target prerequisites. Check
   package PHP constraints, installed extensions, Node/Yarn engines, Apache
   routing, file paths, scheduler identity, timezone and service lifecycle.
6. Classify each finding as bounded remediation, a required human decision,
   or blocked/unverified. Record vendor support separately from technical success.
7. Agree the change and validation plan before edits outside the authorized scope.
   A Workstream orchestrator may assign runtime, temporary storage, scheduler,
   frontend and tests to separate agents. Give each a precise brief and ownership
   boundary; do not assume child agents inherit the parent conversation.

## Execute and validate

8. Use separate worktrees and disposable target instances. Preserve evidence
   from failed attempts. Do not reset the preserved reference instance.
9. Run a baseline reproduction and a targeted regression for each fix. Follow
   with the required full suites, native integration and user-flow checks.
10. Assemble a single final commit. Rebuild and rerun required acceptance gates
    on that snapshot. Include source changes, relevant tests and setup scripts
    in the snapshot; do not claim clean-SHA proof from undocumented dirty work.
11. Record every gate's source SHA, target ID, command/flow, timestamp and
    sanitized artifact hashes. Use
    [the report template](../../../migration/templates/report.md).
    Run the evidence consistency checker documented in `migration/README.md`.
    The checker validates records and hashes; it does not execute the application
    or independently establish that a recorded result is true.

## Decide and hand off

12. Escalate changes to product behavior, assertion contracts, dependencies,
    support assumptions and cutover scope. Preserve the actual answer, owner
    and affected source SHA. Do not ask repeatedly for an unchanged decision.
13. Report blockers without inventing success. Publish draft PRs only within
    the agreed destination and authorization. Keep merge and production release
    decisions with the designated owner.
14. Record reusable improvements as reviewed changes to this skill, its adapter,
    profile or scripts. Keep application-specific settings out of the generic
    procedure. A successful SuiteCRM run does not prove reuse on another app.

## Completion

Deliver the report, exact final SHA, gate evidence, remaining risks, decision
record and rollback result. Separate preproduction acceptance from production
cutover. Treat a missing prerequisite, failed mandatory gate or pending
acceptance as an incomplete migration, even when component PRs are merged.
