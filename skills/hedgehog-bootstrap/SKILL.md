---
name: hedgehog-bootstrap
description: Use once, at the start of a new Hedgehog project, to land the core workspace and scaffold whichever add-ons (Auth, Queue, Mobile) planning intake turned on (`.hedgehog/addons.yaml`). Runs when the `bootstrap` agent runs, which `planner` invokes automatically after Confirm & Lock. Scoped to project scaffolding; per-module work runs through the `hedgehog-loop` skill, one step at a time.
---

# Hedgehog Bootstrap

Scaffolds Phase 2 (Scaffold) of the bootstrap sequence: whichever add-ons
(Auth, Queue, Mobile) planning intake's scope boundary calls for, recorded
in `.hedgehog/addons.yaml`. Phase 0 (BMAD elicitation) and Phase 1 (mining
into the build graph) closed before this runs, and `hedgehog-loop` takes
over after it. This skill touches no domain modules (no schema, contract,
or `libs/<module>/` content): that is Phase A.

Core lands via `hedgehog-bootstrap-full-stack-app-core`, run first and
unconditionally. This skill covers only what is project-specific: whether
Auth, Queue, and Mobile are on, and scaffolding them.

Run the `nx g` commands below via nrwl's [nx-generate](https://github.com/nrwl/nx-ai-agents-config/tree/main/skills/nx-generate) skill, which dry-runs
and verifies generator flags against the installed Nx version, and the
`nx run` / `nx affected` commands via
[nx-run-tasks](https://github.com/nrwl/nx-ai-agents-config/tree/main/skills/nx-run-tasks). The commands below are the spec; those
skills execute it.

## Add-ons

The core is the fixed floor, landed by `hedgehog-bootstrap-full-stack-app-core`.
Each add-on is standing infra with a real ongoing cost (a service to run, a
secret to manage, a seam to keep idempotent) that a project without the
matching need shouldn't carry. The core stack table, add-on table and
monorepo layout are owned by the root CLAUDE.md's **The constants**
section. Each add-on is on or off per project, decided at planning intake's
Confirm & Lock (`planner`) and recorded in `.hedgehog/addons.yaml`; a step
for an add-on that is off is skipped entirely, not stubbed.

| Add-on | Trigger (from planning intake scope) |
|---|---|
| **Auth** | The product has accounts, logins, or per-user data |
| **Queue** | At least one operation is genuinely long-running, retried, or fanned out |
| **Mobile** | Mobile is explicitly in scope |

### Queue add-on: seam in, usage deferred

When the Queue add-on is on, the seam goes in on day one: Redis on
Railway, a `worker` app, a `Queue` port with a BullMQ adapter (the
repository pattern). Usage waits for need: an operation goes async only
when it is long-running, retried, or fanned out, and the enqueue-vs-await
decision lives at the controller layer. Workers are idempotent
(at-least-once delivery).

## Before running

Intent records exist in the build graph (`hedgehog status`) and
`.hedgehog/addons.yaml` exists. Without them, stop and point to `planner`.

Run `hedgehog-bootstrap-full-stack-app-core` first if core hasn't landed
(`nx.json` at the repo root means it has); it owns the re-run guard and the
Docker check.

## Steps (run in sequence, one commit per step that actually runs)

### 1. `packages/auth` — Better Auth config *(Auth add-on only)*

Read [Bootstrap step 1: packages/auth](references/step-1-auth.md) when `.hedgehog/addons.yaml` turns the Auth add-on on.

### 2. `apps/worker` — BullMQ seam (Redis, no consumers yet) *(Queue add-on only)*

Read [Bootstrap step 2: apps/worker](references/step-2-worker.md) when `.hedgehog/addons.yaml` turns the Queue add-on on.

### 3. `apps/mobile` — Expo shell *(Mobile add-on only)*

Read [Bootstrap step 3: apps/mobile](references/step-3-mobile.md) when `.hedgehog/addons.yaml` turns the Mobile add-on on.

## Step order

Auth, then Queue, then Mobile: Auth's guard should exist before other
infra touches `apps/api`. Queue and Mobile are independent of each other.
All add-ons off runs zero steps.

## After Bootstrap

Once every `on` add-on has its commit landed, hand off to `hedgehog-loop`.

## Constraints

- A step for an add-on that `.hedgehog/addons.yaml` leaves off is skipped,
  and the skip is stated plainly.
- A skipped Auth or Queue step leaves that add-on's packages declared in
  root `package.json`. Delete them (`better-auth` and
  `@thallesp/nestjs-better-auth` for Auth; `bullmq` and `ioredis` for Queue)
  and re-run `pnpm install` so the lockfile drops them, in the same commit
  that records the skip. Mobile's packages were never in the install.
- A version number never goes into a command in this file. Auth and Queue
  versions come from root `package.json`, Mobile's from
  `addon-versions.json`; a typed version is invisible to `nx migrate`,
  `pnpm outdated`, and CI's add-on gate.
- If a generator or package name changed upstream, verify against current
  docs before running the command; the stack's libraries stay as chosen.
- Each step that runs is its own commit, in order.
