# First arrival in a package

Every layer scope names a directory inside a package
(`packages/contracts/src/{module}/**`, `libs/{module}/repository/**`), and
on the first module through that layer the package doesn't exist yet. Its
shell (`package.json`, `tsconfig*.json`, `vitest.config.mts`,
`src/index.ts`) lands outside the scope glob, because no `{module}`-bearing
glob covers a package root, and would sit uncommitted until the `join`
layer's `**` scope sweeps it in. A generator can also drop shared source at
the `src/` root on that first pass (the `contract` generator's
`timestamp.ts`, a Zod util every module imports); it needs the same
widening. See [scaffolding a layer](scaffolding.md) for what a generator
lands and the workspace wiring a new package needs.

The packet says so: when the package a scope points into has no
`package.json` on disk yet, `hedgehog next`/`show` prints a **FIRST
ARRIVAL** section under ALLOWED SCOPE carrying the exact command for that
task. Run it before building: the widening is available only while the task is
still `ready`, and a verify that rejects the shell paths blocks the task.

```bash
hedgehog override add TASKS-CONTRACT \
  --scope 'packages/contracts/*' \
  --scope 'packages/contracts/src/*' \
  --reason 'first module through the contract layer also creates the package shell'
```

`packages/contracts/src/*` is non-recursive, so it covers `src/index.ts`
and `src/timestamp.ts` without also granting the module subdirectory the
layer's own `packages/contracts/src/{module}/**` scope already covers.

`.hedgehog/overrides/*.json` is additive, per-task, committed, and replayed
by `plan`, `--recompile` and `db rebuild`, so the exception survives a
rebuild and stays reviewable. It widens the one task that creates the
package, so module two's task keeps the narrow scope.

Which tasks need it: the first module through `contract`
(`packages/contracts`) and through `hook` (`packages/hooks`), and every
module's `repository` and `service`, since `libs/{module}/repository` and
`libs/{module}/service` are new libs per module, but the layer's own
`libs/{module}/repository/**` glob covers the package root, so no override
is needed. `schema` and `controller` never need one: `packages/db` and
`apps/api` ship with core.

The override is for a package shell the layer creates, not for routing
around a violation the Correction Protocol should handle.
