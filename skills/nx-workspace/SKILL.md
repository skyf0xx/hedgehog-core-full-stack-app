---
name: nx-workspace
description: "Explore and understand Nx workspaces. USE WHEN answering questions about the workspace, projects, or tasks. ALSO USE WHEN an nx command fails or you need to check available targets/configuration before running a task. EXAMPLES: 'What projects are in this workspace?', 'How is project X configured?', 'What depends on library Y?', 'What targets can I run?', 'Cannot find configuration for task', 'debug nx task failure'."
---

# Nx Workspace Exploration

Read-only exploration of this core's workspace: `apps/api`, `apps/web`,
`apps/mobile` (Mobile add-on only), per-module `libs/<module>/repository`
and `libs/<module>/service`, and the shared `packages/*`. `nx-generate`
scaffolds a layer and `nx-run-tasks` runs build/lint/test/typecheck.

Run commands via `pnpm nx` (Hedgehog workspaces are pnpm-only). Ask for
`--json` and compute answers with `jq` rather than counting output by hand.

## Projects

`pnpm nx show projects` lists projects. `-p`/`--projects` filters work
across `run-many`, `release`, and `show projects`: names, globs, tags
(`tag:type:service`), directories, and negation (`!tag:private`). Other
filters: `--withTarget build`, `--type lib`, `--affected`.

```bash
pnpm nx show projects -p 'tag:type:service,!tag:type:adapter'
```

The tag scheme is in the per-layer `tags` of the root `core.yaml`.

## Project configuration

`pnpm nx show project <name> --json` returns the full resolved
configuration, including targets inferred by plugins. `project.json` holds
only partial configuration, so read this instead.

```bash
pnpm nx show project web --json | jq '.targets | keys'
pnpm nx show project web --json | jq '.targets.build'
pnpm nx show project web --json | jq '{name, root, projectType, tags}'
```

The schema is at `node_modules/nx/schemas/project-schema.json`.

## Workspace configuration

Read `nx.json` directly (`targetDefaults`, `namedInputs`, `plugins`,
`generators`); its schema is `node_modules/nx/schemas/nx-schema.json`.

## Affected projects

Read the [affected projects reference](references/AFFECTED.md).

## Project graph

`pnpm nx graph --print` prints nodes and dependencies as JSON.

```bash
pnpm nx graph --print | jq '.graph.dependencies["web"]'
pnpm nx graph --print | jq '.graph.dependencies | to_entries[] | select(.value[].target == "hooks") | .key'
```

## Troubleshooting

- "Cannot find configuration for task X:target": list the project's targets
  (`pnpm nx show project X --json | jq '.targets | keys'`) and the projects
  that have it (`pnpm nx show projects --withTarget target`).
- "The workspace is out of sync": `pnpm nx sync`, then `pnpm nx reset` if
  the cache is still stale.
