---
name: hedgehog-bootstrap
description: Use once, at the start of a new Hedgehog project, to land the core workspace and scaffold whichever add-ons (Auth, Queue, Mobile) planning intake turned on (`.hedgehog/addons.yaml`). Runs when the `bootstrap` agent runs, which `planner` invokes automatically after Confirm & Lock. Scoped to project scaffolding; per-module work runs through the `hedgehog-loop` skill, one step at a time.
---

# Hedgehog Bootstrap

Scaffolds a Hedgehog project's Bootstrap phase: the always-on core, plus
whichever named add-ons (Auth, Queue, Mobile) planning intake's scope
boundary (`planner`, running BMAD-METHOD's planning shelf then mining it
— see that agent) actually calls for. This is Phase 2 (Scaffold) of the
overall bootstrap sequence — Phase 0 (BMAD elicitation) and Phase 1
(mining into the build graph and `.hedgehog/addons.yaml`) already closed
by the time this skill runs. After this closes, `hedgehog-loop` takes
over per module, one step at a time.
This skill touches no domain modules — no schema, no contract, nothing
under `libs/<module>/`. That's Phase A, started fresh after Bootstrap
closes.

**Core lands via `hedgehog-bootstrap-full-stack-app-core`, run first, unconditionally.**
That skill copies a pre-built, pre-verified workspace (Nx, enforcement
config, `packages/db`, `apps/api`, `apps/web`) rather than generating it
live — core is identical on every project, so it's built once upstream
and copied, not re-derived per project. This skill covers only what's
still genuinely project-specific: whether Auth, Queue, and Mobile are on,
and — if so — scaffolding them.

Run the `nx g` commands below via nrwl's [nx-generate](https://github.com/nrwl/nx-ai-agents-config/tree/main/skills/nx-generate) skill — it dry-runs
and verifies generator flags against the installed Nx version. Run the
`nx run` / `nx affected` commands via
[nx-run-tasks](https://github.com/nrwl/nx-ai-agents-config/tree/main/skills/nx-run-tasks) the same way. The commands below are the spec; those
skills execute it correctly.

## The Stack: core + add-ons

Hedgehog has one non-negotiable **core** — applied to every project that
uses Hedgehog at all, regardless of size — plus a small set of named
**add-ons**, each scaffolded only when planning intake's scope boundary
(`planner`) actually calls for it. The core is not "the small version of
the stack"; it's the fixed floor, landed by `hedgehog-bootstrap-full-stack-app-core`.
Add-ons are not "extra polish"; each is standing infra with a real
ongoing cost (a service to run, a secret to manage, a seam to keep
idempotent) that a project without the matching need shouldn't carry.

The core stack table, the add-on table and the monorepo layout are owned
by the root CLAUDE.md's **The constants** section; this skill does not
restate them. `docs/design` fills in per module during Phase B; nothing
to scaffold here beyond the empty directory.

### Add-ons (scaffolded only when planning intake calls for them)

Each row is independent — on or off per project, decided at planning
intake's Confirm & Lock (`planner`) and recorded in
`.hedgehog/addons.yaml`. Turning one on inserts its Bootstrap step(s)
into the sequence below; turning it off means that step is skipped
entirely, not stubbed or partially wired.

| Add-on | Trigger (from planning intake scope) |
|---|---|
| **Auth** | The product has accounts, logins, or per-user data |
| **Queue** | At least one operation is genuinely long-running, retried, or fanned out |
| **Mobile** | Mobile is explicitly in scope |

A project with none of these on is still a full Hedgehog project — Nx,
NestJS, Postgres, Docker, ts-rest, the phase discipline, and every gate
still apply (all landed by `hedgehog-bootstrap-full-stack-app-core`).
What's cut is infra with no consumer, not the discipline itself.

### Queue add-on: seam in, usage deferred

When the Queue add-on is on, it goes in as a day-one standing default:
Redis provisioned on Railway, a `worker` app in the monorepo, a `Queue`
port with a BullMQ adapter (same pattern as repositories) — but usage
stays last-responsible-moment even then: an operation goes async only
when it genuinely needs to (long-running work, retries, fan-out).
Services don't know how their results are returned — the enqueue-vs-await
decision lives at the application/controller layer. Workers are
idempotent (at-least-once delivery). A project where nothing meets that
bar doesn't get the seam at all — see the Add-ons table above.

## Before running

Confirm planning intake already happened — intent records should exist in
the build graph (`hedgehog status`) and `.hedgehog/addons.yaml` should
exist, recording which add-ons (Auth, Queue, Mobile) are on for this
project. No intents yet, or no `.hedgehog/addons.yaml`: stop and point to
`planner` rather than guessing which add-ons apply.

Run `hedgehog-bootstrap-full-stack-app-core` first, unconditionally, if it hasn't
already landed core (`nx.json` at the repo root means it has). That skill has its own re-run guard and Docker check — don't
duplicate those here.

## Steps (run in sequence, one commit per step that actually runs)

### 1. `packages/auth` — Better Auth config *(Auth add-on only)*

Read [Bootstrap step 1: packages/auth](references/step-1-auth.md) when `.hedgehog/addons.yaml` turns the Auth add-on on.

### 2. `apps/worker` — BullMQ seam (Redis, no consumers yet) *(Queue add-on only)*

Read [Bootstrap step 2: apps/worker](references/step-2-worker.md) when `.hedgehog/addons.yaml` turns the Queue add-on on.

### 3. `apps/mobile` — Expo shell *(Mobile add-on only)*

Read [Bootstrap step 3: apps/mobile](references/step-3-mobile.md) when `.hedgehog/addons.yaml` turns the Mobile add-on on.

## Step order

A project with every add-on off runs zero steps from this file; a
project with all three on runs three, in this order (Auth before Queue
before Mobile, since Auth's guard should exist before other infra
touches `apps/api`, and Queue/Mobile have no ordering dependency on each
other).

## Locked format/lint config

One shared config, extended everywhere — landed by
`hedgehog-bootstrap-full-stack-app-core`, referenced (not re-created) by every add-on
step above:

- `packages/config/eslint-base.js` — flat config, extended by every
  app/lib.
- `packages/config/prettier.js` — the shared base, *without*
  `prettier-plugin-tailwindcss` (that's `apps/web`'s own config, already
  wired by `hedgehog-bootstrap-full-stack-app-core`).

A per-app override request signals to fix the base config at the source.

## After Bootstrap

Once every `on` add-on in `.hedgehog/addons.yaml` has its commit landed
(core's commit already landed via
`hedgehog-bootstrap-full-stack-app-core`), hand off to `hedgehog-loop` —
from here, every domain module goes through Phase A layers one at a
time via `hedgehog next`/`hedgehog verify`, each its own commit.

## Constraints

- Run `hedgehog-bootstrap-full-stack-app-core` first, unconditionally, before any step
  in this file — never scaffold an add-on against a core that hasn't
  landed and verified clean.
- Add-on steps (Auth, Queue, Mobile) run only if `.hedgehog/addons.yaml`
  (written by `planner` at planning intake) turns that add-on on — say so
  plainly and skip otherwise, don't leave it ambiguous whether the step
  was considered.
- A skipped Auth or Queue step leaves that add-on's packages declared but
  unused, since the core ships them in root `package.json`. Delete the
  skipped add-on's entries (`better-auth` and
  `@thallesp/nestjs-better-auth` for Auth; `bullmq` and `ioredis` for
  Queue) and re-run `pnpm install` so the lockfile drops them. Do this in
  the same commit that records the skip. Mobile needs nothing — its
  packages were never in the install to begin with.
- Never write a version number into a command in this file. Auth and
  Queue versions come from root `package.json`; Mobile's come from
  `addon-versions.json`. A version typed into a step is invisible to
  `nx migrate`, to `pnpm outdated`, and to CI's add-on gate, so it drifts
  silently in whichever direction the day's npm resolution happens to
  take it.
- Don't add domain schema, contracts, or any `libs/<module>/*` content —
  that's Phase A, started after Bootstrap, one module at a time.
- Don't deviate from the package/library choices above, for whichever
  steps actually run. If a generator or package name changed upstream
  since this was written, verify against current docs before running the
  command — don't substitute a different library. Skipping an add-on
  step whose trigger genuinely isn't in scope is not a deviation; adding
  a library the stack doesn't call for, or dropping one it does, is.
- Each step that runs is its own commit, in order — same unit-of-work
  discipline as every other step in the discipline, even though this is
  infra rather than a domain module.
- Never substitute a natively-installed Postgres or Redis, even to match
  a contributor's existing local setup — see `hedgehog-bootstrap-full-stack-app-core`'s
  **Local infra: Docker, always**.
