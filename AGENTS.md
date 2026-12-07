# SuiteCRM repository guide

## Architecture and scope

SuiteCRM 8.10.2 combines Angular 18 (`core/app/core`, `core/app/shell`),
Symfony/API Platform (`core/backend`), module handlers (`core/modules`), and
the SuiteCRM 7 runtime (`public/legacy`). Preserve legacy authorization and
the existing extension boundaries. Read `.github/CONTRIBUTING.md` before edits.
Report security findings through `.github/SECURITY.md`, not a public issue.

This fork contains migration work, not a declaration of vendor support for
Windows. Read [migration/README.md](migration/README.md) for the reusable workflow.
Use `/migrate-verified` for a new assessment or a controlled migration iteration.

## Commands

Run from the repository root. Read the actual lockfiles and package scripts
before selecting tool versions; Composer platform overrides are not installed DLLs.

- PHP install: `composer install`; actual locked platform: `composer check-platform-reqs --lock`.
- Frontend: `corepack yarn install --immutable`, then `corepack yarn merge-angular-json`.
- Production assets: `corepack yarn build`, then `corepack yarn build:extension defaultExt`.
- Angular tests: `corepack yarn ng test core --watch=false --browsers=ChromeHeadless`
  and the corresponding `ng test shell` command. Run the required unfiltered suites.
- PHP unit suite: `php vendor/bin/codecept run unit`. Report bootstrap failures;
  do not replace dependencies with stubs and describe the result as a full-suite pass.
- Playbook tooling: `node --test scripts/migration/verify-evidence.test.mjs`.

On Windows use `corepack.cmd` where PowerShell requires an explicit launcher.
See [docs/frontend-source-build.md](docs/frontend-source-build.md).
Record browser executable, OS, timezone, runtime versions and source SHA with results.

## Changes and decisions

- Preserve existing staged, unstaged and untracked work and configured Git identity.
- Keep each component's patch bounded; do not edit another owner's active worktree.
- Use committed lockfiles. Escalate dependency upgrades, target-support exceptions,
  production behavior changes and extensions of scope before dependent work.
- Diagnose stale tests separately from product bugs. Explain assertion changes;
  do not skip tests or raise timeouts merely to obtain a green result.
- Use disposable databases and synthetic records. Do not run effectful default
  scheduler jobs against a preserved database to demonstrate success.
- Never commit credentials, installed legacy configuration, database dumps or raw
  private logs. Keep local evidence under ignored `.migration-evidence/`.

## Acceptance and publication

- Distinguish Linux checks, OS simulations and native Windows execution.
- Validate the final combined source SHA. Component results from different SHAs
  or target instances do not constitute combined acceptance.
- Record pass, fail, blocked, not-run and approved exceptions explicitly.
- Verify record persistence after a fresh browser session; verify scheduler job
  completion independently of the runner's exit code.
- Open draft PRs only when publication is authorized; do not merge automatically.
  Follow `.github/PULL_REQUEST_TEMPLATE.md` and state exact validation limits.
- Approval text is guidance, not an access-control mechanism. Enforce release
  permissions through repository controls and the agreed release process.
