---
name: nx-run-tasks
description: Helps with running tasks in an Nx workspace. USE WHEN the user wants to execute build, test, lint, serve, or run any other tasks defined in the workspace.
---

Runs this workspace's targets (`build`, `lint`, `test`, `typecheck`,
`serve`) via `pnpm nx`; `nx-workspace` lists which targets a project has.
Any command takes `--help`.

```
pnpm nx run <project>:<task>              # e.g. api:test, web:build
pnpm nx run-many -t build test lint typecheck
pnpm nx run-many -t test -p api web       # filter by project
pnpm nx run-many -t test --projects=tag:type:service
pnpm nx affected -t build test lint       # changed projects and dependents
pnpm nx affected -t test --base=main --head=HEAD
```

`run-many` runs every project unless `-p` filters; `--exclude` and
`--parallel` (default 3) tune it. The root `core.yaml`'s per-layer `tags`
give the tag scheme. Flags for `run`, `run-many`, and `affected`:
`--skipNxCache`, `--verbose` (stack traces), `--nxBail` (stop at the first
failure), `--configuration=<name>`.
