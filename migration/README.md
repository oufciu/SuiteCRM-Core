# Migration playbook retained from the SuiteCRM pilot

This package codifies the migration approach for the `oufciu/SuiteCRM-Core`
fork. It is suitable for a demonstration of assets retained after migration.
It does **not** certify that the migration, vendor support, production data
transfer or production cutover succeeded. Example acceptance records are pending.

The package was prepared against fork `hotfix` at
`7b7335e7d3e0cfe84093e115ef1989d5d83caa8a`. Confirm the actual branch/SHA before
using it on `runtime` or another revision. It adds instructions and a small
consistency checker; it does not change application behavior or dependencies.

## Start in Factory

1. Commit the package to the fork's intended branch and open a **trusted**
   repository session on each execution machine.
2. Read [AGENTS.md](../AGENTS.md). Use `/skills` to inspect the effective
   `migrate-verified` skill. Open a new session if discovery has not refreshed.
3. Invoke `/migrate-verified` with the target, scope and acceptance owner. The
   explicit name avoids confusing this repository workflow with the product's
   Workstream `/migrate` planning mode or an older local skill named `migrate`.
4. If a Workstream coordinates the job, brief every worker with its scope,
   source revision, target ID and applicable repository instructions.

Example request:

> /migrate-verified Assess this SuiteCRM revision for native Windows + Apache.
> Refresh the dependency mapping, identify support and architecture decisions,
> and prepare bounded fixes with native evidence. Use synthetic data. Open only
> authorized draft PRs; final acceptance must use one combined source SHA.

## What belongs where

| Location | Responsibility |
| --- | --- |
| `AGENTS.md` | Repository architecture, real commands, change limits and acceptance rules |
| `.factory/skills/migrate-verified/SKILL.md` | Reusable assessment/execution procedure |
| Skill `references/suitecrm.md` | SuiteCRM source boundaries and native checks |
| `migration/targets/windows-apache.example.json` | Unapproved example target and mandatory gates |
| `migration/templates/report.md` | Decision and evidence handoff |
| `scripts/migration/` | Dependency-free evidence tooling and its tests |

The historical `inventory.mjs`, editable dependency mapping and wiki generator
described in the Analyze session are not reproduced here: their source was not
present in this fork revision. Reuse them only after locating and reviewing the
actual files. Do not claim that a summary, wiki or this package includes them.

## Create and check an acceptance record

Use Node.js 22 or newer for the dependency-free tooling. This package's tooling
tests were run on native Windows with Node.js 24.20.0; this is not a SuiteCRM
frontend compatibility claim. Keep the application build on its pinned toolchain.
These commands do not start SuiteCRM, install packages, create users or change databases.

Copy the example profile into ignored `.migration-evidence/target.json`; set the
intended environment ID and actual versions. Review its mandatory gates and
required decisions **before** execution. Do not weaken them to fit a failing run.
Replace the placeholder below with the clean final combined commit SHA:

```text
node scripts/migration/init-evidence.mjs --profile .migration-evidence/target.json --sha FINAL_40_CHARACTER_SHA --out .migration-evidence/run.json
node scripts/migration/verify-evidence.mjs --profile .migration-evidence/target.json --expected-sha FINAL_40_CHARACTER_SHA .migration-evidence/run.json
```

The initializer refuses to overwrite a file and creates only `not-run` gates
and pending approvals. The checker returns `1` until required evidence and
approvals exist. It requires each mandatory gate to pass on the expected SHA
and target, with an observed timestamp, command/flow and at least one SHA-256
verified local artifact. Artifact paths are relative to the record's directory
and cannot escape it, including through a symlink.

Decisions and acceptance must identify an owner/reviewer and reference the same
SHA. A decision approval does not grant tool permissions. The checker validates
record consistency and file hashes, not the truth of test results or the
authenticity of a typed reviewer name. Independent review remains mandatory.
Non-applicable gates require a separately reviewed target profile; this initial
SuiteCRM profile deliberately has no automatic waiver mechanism.

```text
node --test scripts/migration/verify-evidence.test.mjs
```

## Scale to the next workload

Version and review the common skill and tooling. Keep project commands in each
repository's `AGENTS.md` and target details in its own profile. Use fresh target
instances and separate Workstreams where application ownership differs. Record
the recipe commit, application SHA, target identity, adaptation effort, human
hours and total cost. Prove reuse on a second workload before claiming scale.

Runbook text and skill metadata are instructions, not access controls. Use the
organization's approved models/tools, repository permissions and release gates.
