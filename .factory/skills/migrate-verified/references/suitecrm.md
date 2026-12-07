# SuiteCRM adapter

Read this when applying `migrate-verified` to this repository. Derive current
constraints from the checked-out files; historical version choices are not a
current support or security recommendation.

## Dependency and source checks

- Inspect `composer.json`, `composer.lock`, `package.json`, `yarn.lock`,
  `.yarnrc.yml`, `core/angular/` and `core/yarn/plugins/`.
- Inspect each locked package's PHP and `ext-*` requirements. Choosing Doctrine
  transport does not remove extension requirements of installed bridge packages.
- Compare the actual PHP CLI and web-server extension inventories. A simulated
  Composer `config.platform` value does not install an extension.
- Check the current vendor compatibility matrix and record its URL/date. Native
  execution success and official vendor support are separate decisions.
- Respect the pinned Yarn release and lockfiles; do not substitute `npm install`.

## Component ownership

| Area | Source | Evidence to collect |
| --- | --- | --- |
| Runtime | `public/index.php`, `bin/console`, installer/config; setup scripts if present | Fresh native install, routing and protected paths, CLI/web parity, start/stop |
| Temporary storage | `core/backend/MediaObjects/Service/TemporaryFile/` | Relative, drive-rooted and UNC-path handling; real local read/write/cleanup |
| Scheduler | `core/backend/Schedulers/`, `bin/console`, Windows launcher if present | Exact allow-listed principal, rejected principal, job completion, task trigger |
| Frontend | `core/app/`, `core/angular/`, `core/yarn/`, `extensions/defaultExt/` | Workspace generation, production core/shell/extension build, unfiltered tests |

Do not assume `scripts/windows/runtime.ps1`, `bin/windows/scheduler.ps1` or an
earlier `tools/migrate-deps` script is installed. Inspect first; flag missing
setup/launcher assets rather than inventing commands or copying private state.

## Native acceptance details

- Apply [the frontend build guide](../../../../docs/frontend-source-build.md).
  Run core and shell tests without filters after targeted repairs; record
  pass/fail/skipped counts and timezone. If fixtures or AspectMock bootstrap
  fail, distinguish inherited failures from regressions without hiding either.
- Read [scheduler guidance](../../../../docs/windows/scheduler.md). Use a new
  disposable instance with effectful default jobs disabled for a marker-only
  probe. A successful task exit or help page is not proof of a completed job.
  On-demand execution does not prove a recurring trigger.
- Exercise create/read/update/logout/login/read/delete with synthetic data.
  Reopen a deep link and list, inspect persistence independently, and record
  browser exceptions. A successful CRUD flow is not a clean-console result.
- Check concurrent cold and warm production requests, legacy theme/assets,
  authorization, cache/session writes, and deterministic shutdown.
- For a data migration, separately reconcile record counts, relationships,
  attachments and customizations; rehearse restore/rollback. A fresh empty
  install is not a transfer of an existing production database.

## Evidence discipline

Use one final clean source SHA and one named target snapshot for acceptance.
Retain separate component evidence as supplementary findings. Re-run affected
gates after source/configuration changes. Use target IDs that do not contain
credentials or private hostnames. Hash sanitized artifacts, not secret-bearing
logs, and keep the original private evidence outside published artifacts.
