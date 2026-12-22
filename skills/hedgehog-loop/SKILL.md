---
name: hedgehog-loop
description: Use for every unit of work once a Hedgehog project is bootstrapped — building one layer (schema, contract, repository, service, controller, hook, screen) per module, gated by `hedgehog verify` and committed one layer at a time. Triggers on "next step", "build this module", "what's next", or the start of any work session on a bootstrapped project. Also covers the Correction Protocol for fixing a wrong upstream step.
---

# Hedgehog Loop

The operating loop for a bootstrapped full-stack-app project. The
core-neutral cycle (claim, dispatch, verify, debt and decisions, the
intent check), the Test-depth and review rule, the Friction log, the
Correction Protocol with its Post-build entry, the Stop Condition, the
Graph exits, and clearing context are owned by `hedgehog-orchestrating`;
this skill cites those sections by name and adds only what is specific to
this core. `hedgehog core show` prints the layer sequence with each
layer's scope, verify command and commit message; `hedgehog status` and
`hedgehog ready` are the live list of what is built and what is next.

## Determine phase

- **Phase A** — the backend layers, schema through controller.
- **Phase B** — hook and screen, once Phase A is closed for the module.

Phase A is closed for a module when `hedgehog status` shows its
`controller` task `complete` (`hedgehog why <path>` names the task behind
a specific file). Until then the module is in Phase A.

## The Domain Module Pattern

Root CLAUDE.md's Core rules own "one table = one domain module" and
"FK-by-ID only"; this section is their mechanics. The schema is the source
of truth for module boundaries. If `orders.user_id` references `users`,
`orders` holds a plain FK column and its service knows the related entity
only as an ID. To get the related row, resolve it at the contract/controller
layer (parallel calls to each module's own endpoint) or join against the
other module's *schema* inside the repository. `eslint-base.js`'s
`no-restricted-imports` rule for `libs/*/service/**` fails lint on a
service reaching a `*.adapter`, `drizzle-orm`, or `packages/db`. A junction
table (e.g. `order_items`) is one module with two FK-by-ID columns.

`pattern: vertical-slice` in the root `core.yaml` means every layer's
scope carries `{module}`, so the chain runs once per module,
independently, joined only at the exclusive `join` layer.

Queue infra needs the Queue add-on on (`.hedgehog/addons.yaml`'s
`queue.on`) and an operation that genuinely needs async (long-running,
retries, fan-out); the normal case has no queue. It is port + BullMQ
adapter, the repository's shape, and is project infra rather than a
compiled layer: the root `core.yaml` has no `queue` layer, so it is built
in the `controller` layer's packet and verified by that layer's check. With
the add-on off there is no `apps/worker`, and an operation that seems to
want async is a question for `planner`, not a one-off queue.

## Who builds what

The cycle's dispatch step (`hedgehog-orchestrating`, "The cycle") takes
the agent per layer from here: `backend-eng` builds Phase A layers
(`schema` through `controller`), `front-end-eng` builds Phase B layers
(`hook`, `screen`), one claimed packet per dispatch.

Between the `hook` task going `complete` and `front-end-eng` starting the
`screen` layer, `ux-planner` runs once per module (see its agent file for
inputs and output). Its first run signals to the user that Phase B has
started, and is the point a mockup, screenshot, or export (Google Stitch,
Figma) can be handed over. Its `docs/design/<module>.md` is in the
`screen` layer's scope, so that layer's `hedgehog verify` commits it.

## Core additions to the cycle

- **Verify radius.** Every per-module layer's verify radius equals its own
  scope (the root `core.yaml`'s header says so), so a layer's verify
  measures internal consistency only. The real test bar and the `reviewer`
  pass sit at `join`, the workspace-wide `exclusive: true` layer that runs
  the full typecheck and test suite after every module's layers land
  (`hedgehog-orchestrating`, "Test-depth and review rule").

## Scaffolding a layer

Every layer starts from its generator in `tools/generators/`, and a new
package needs `pnpm install`/`pnpm nx sync` before `hedgehog verify` can
run on it. Read the [scaffolding reference](references/scaffolding.md) for
the generator commands, flag contract, and workspace-wiring steps. What
is authored on top is the entity-specific delta: fields and types,
business rules, and the screen's UX intent.

## First arrival in a package

The first module through a layer whose scope names a directory inside a
package that doesn't exist yet on disk needs its scope widened for that
one task, since the package shell lands outside the layer's own
`{module}`-bearing glob. Read the [first arrival
reference](references/first-arrival.md) for which layers this applies to
and the `hedgehog override add` command it calls for.

## Intra-step conventions

The Nx boundaries, phase gate, and lint own the structural rules. These
are the conventions inside a step that they can't see, so module N is built
the way module 1 was. The `reviewer` agent checks them at a phase boundary.

- **Errors are thrown, typed, and domain-named.** A service throws a
  domain error (`OrderNotFoundError`, not a bare `Error` or an HTTP
  exception) and the controller is the only layer that maps domain errors
  to status codes. A failure a caller must branch on is thrown, never
  returned as `null`/`undefined`.
- **Repository not-found returns `undefined`; the service decides.** A
  `findById` miss is plain absence; the service turns it into a thrown
  domain error when the operation requires the row. Adapters report
  absence and the service interprets it.
- **Validation lives at the contract boundary, once.** Input is
  Zod-validated at the controller via the ts-rest contract. Past that
  boundary, types are trusted — services and repositories don't re-parse.
  An invariant the Zod schema can't express (e.g. "can't cancel after
  payment") is a thrown domain error in the service, not a second parse.
- **Multi-write operations are transactional.** A service method that
  writes more than once wraps the writes in one Drizzle transaction,
  passed through the port.
- **Services are pure domain logic.** Logging, HTTP, and queue mechanics
  live at the controller/adapter edge.

## Correction Protocol

`hedgehog-orchestrating`'s "Correction Protocol" section owns the steps
(including its "Post-build entry" for a structural fault found after the
Stop Condition). One addition on this core: if the patched layer lives in
a workspace package (e.g. `packages/hooks`, `packages/contracts`) that a
running `web`/`mobile` dev server consumes, run that package's `nx run
<pkg>:build` before re-verifying anything downstream; the dev server
resolves `dist/`, so an unbuilt patch looks unchanged.

## Phase Transition Checks

Phase B opens for a module once its `controller` task is `complete` and
the contract is callable and typed (contract tests pass). The CLI holds
the order: a `hook` task has an incomplete dependency until then, so
`claim` never hands it out (`src/db/next.mjs`, `incompleteDependencies`).
The `reviewer` agent checks what the mechanical gate can't; typecheck,
lint, and unit tests are lefthook's. This is the list it works from at a
full-stack-app phase boundary:

- **Port discipline**: a module's port interface and its Drizzle adapter
  share one lib, so the tag graph has to allow `type:service →
  type:adapter` and the real check is at the import level: does the
  service import the port from the repository lib's entry point, or the
  concrete `*.adapter`? Does anything in `apps/api` outside a
  `*.module.ts` construct an adapter? Read the actual imports, since an
  adapter file not named `*.adapter.ts` opts out of the lint rule. Check a
  project's resolved tags with `nx show project <name> --json`
  (`nx-workspace`): `project.json` omits tags inferred by plugins.
- **FK-by-ID discipline**: cross-module data resolved by ID at the
  contract/controller layer, never by reaching into another module's
  tables.
- **Module granularity**: is this actually one table = one module, or has
  scope crept — two tables sharing a service, or a junction table
  absorbed into one side's module instead of standing alone?
- **Contract shape**: does the Zod/ts-rest contract match what Phase B
  will need, or does it leak implementation detail that will force a
  breaking change once hooks are built against it?
- **Queue seam**: queue infra only with the add-on on and an operation
  that needs async. With the add-on off, any `apps/worker` or queue infra
  is itself a finding.
- **Intra-step conventions** (above). Drift is a Warning unless it breaks
  Phase B.
- **Security/correctness**: unvalidated input reaching a Drizzle query
  outside the contract boundary, secrets, obvious logic errors, scoped to
  what is new since the last review point.

The review point is the commit that closed the module's `controller`
task (`hedgehog why <a controller file>` names it); `git diff` from
there, then read every layer of the module, since boundary violations are
invisible from a diff.

A module outside the scope boundary from planning intake needs a stop and
a question; scope that should grow is `planner`'s Re-entry pass, which adds
it to the graph.

## Stop Condition

`hedgehog-orchestrating`'s "Stop Condition" section owns the stop, the
`hedgehog boundary` check, and the handoff to `tweaker` (adjustments) or
`planner` (new scope). On this core, new scope is a new module or feature
and goes to `planner`'s Re-entry pass.
