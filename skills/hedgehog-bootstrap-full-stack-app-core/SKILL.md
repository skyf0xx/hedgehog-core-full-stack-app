---
name: hedgehog-bootstrap-full-stack-app-core
description: Use once, at the start of a new Hedgehog project on the full-stack-app core, before hedgehog-bootstrap's add-on steps, to land the full-stack-app core workspace (Nx, packages/config, packages/db, apps/api, apps/web, and every enforcement file) and verify it's green. Runs as the first move of the `bootstrap` agent, which `planner` invokes automatically after Confirm & Lock. No per-project decisions, no add-on awareness.
---

# Hedgehog Bootstrap — full-stack-app Core

Lands the always-on core of a Hedgehog project (Nx workspace and enforcement
config, `packages/db`, `apps/api`, `apps/web`) by copying this package's
pre-built, pre-verified `workspace/`. The output is deterministic, so it is
committed once upstream rather than re-derived per project.
`hedgehog-bootstrap` calls this skill first, then continues with its own
add-on steps (Auth, Queue, Mobile). Core is identical on every project, so
this skill has no per-project decisions and no add-on awareness.

## What lands

Everything under this package's `workspace/`, copied to the repo root.
The tree shows the files; these are the facts it doesn't:

- The root `core.yaml` is the layer sequence `hedgehog plan`/`verify`/`next`
  read. It is a different file from `.hedgehog/core.yaml`, which exists
  only on an authored core.
- Root `package.json` carries the `pnpm.overrides.esbuild` pin and a `dev`
  script (`docker compose up -d && nx run-many --target=serve,dev
  --projects=api,web --parallel`) that starts Postgres and both apps.
- `docker-compose.yml` is Postgres only; Redis joins if the Queue add-on
  turns on. `.env.example` holds `DATABASE_URL`, `NODE_ENV`, `WEB_ORIGIN`.
- `packages/config/`: `eslint-base.js`, `prettier.js` (no
  `prettier-plugin-tailwindcss`; that is `apps/web`'s own config),
  `env.schema.ts` with core fields only. `WEB_ORIGIN` is the origin
  `apps/api` enables CORS for.
- `packages/db/`: Drizzle client wired to `loadEnv()`, no domain schema.
  `src/schema/index.ts` is an empty barrel a module's `schema` layer adds
  one re-export line to.
- `apps/api/`: Nest shell with `nestjs-pino`, health check only, Vitest
  with `experimentalDecorators`/`emitDecoratorMetadata`, and a smoke test.
  `AppModule` spreads the generated `feature-modules.ts` barrel (see
  **Generated barrels**), so no controller layer edits `app.module.ts`.
- `apps/web/`: Next shell, Tailwind v4 (PostCSS plugin, no
  `tailwind.config.js`), hand-built ShadCN base with a light/dark toggle,
  TanStack Query provider, brand assets and `<head>` metadata (step 4b),
  Vitest for jsdom. `.env.example` holds `NEXT_PUBLIC_API_BASE_URL`, which
  carries `apps/api`'s `/api` global prefix. `apps/web-e2e` gets its own
  `e2e` target from `@nx/next:app`; `apps/api-e2e` is converted to Vitest
  with an explicit `e2e` target.
- `@nx/enforce-module-boundaries` `depConstraints` for these tags, plus the
  `no-restricted-imports` rules that carry port discipline, which a tag
  constraint can't express because a module's port and its Drizzle adapter
  share one lib (`libs/<module>/repository`).
  `enforceBuildableLibDependency` is off: `packages/contracts` and
  `packages/hooks` are source-only and would fail `apps/web`. The matching
  add-on step in `hedgehog-bootstrap` adds `scope:auth`/`scope:worker`/
  `scope:mobile` entries.
- The `@nx/js/typescript` plugin (`typecheck` target) with
  `composite`/`declaration` set on every tsconfig this core touches.

`node_modules` is not part of the copy; `pnpm install` regenerates it
from the committed `pnpm-lock.yaml`.

## Generated barrels

Two files are generated, never hand-edited, so no module's layer touches a
file outside its own scope:

- `apps/api/src/app/feature-modules.ts` — written by
  `tools/generate-feature-modules.cjs` from every
  `apps/api/src/app/*/*.module.ts`; `AppModule` spreads its
  `featureModules` array into `imports`. A module's controller layer only
  creates its own `{module}.module.ts`. The `generate-feature-modules` Nx
  target runs ahead of `build`, `test` and `typecheck`. The imports are
  literal rather than a runtime directory scan, because `apps/api` bundles
  by walking `main.ts`'s static import graph.
- `apps/web/src/app/module-routes.ts` — written by
  `tools/generate-module-routes.cjs` from every
  `apps/web/src/app/*/page.tsx` (route groups and `_`/`.`-prefixed
  directories skipped); the root page renders a link per entry. A module's
  screen layer only creates its own `page.tsx`. The `generate-module-routes`
  Nx target runs ahead of `build`, `dev`, `test` and `typecheck`.

With no domain module yet, both files export empty arrays.

## Steps

### 1. Confirm this hasn't already run

`nx.json` at the repo root means core already landed: stop. A landed core
that seems wrong is a Correction Protocol case (`hedgehog-loop`), patched
at the specific file.

### 2. Confirm Docker is available

`docker --version`. Postgres runs through the landed `docker-compose.yml`
on every host OS and every add-on combination, so "clone the repo, run the
stack" holds for whoever builds. No Docker: stop and point to Docker
Desktop (macOS/Windows) or Docker Engine (Linux); a native Postgres is not
a fallback, even when a contributor already has one running.

### 3. Land this package's `workspace/`

`hedgehog init --ts-full-stack-app` copies `workspace/` to the repo root
at install time. On a project that ran plain `init` and reached
`full-stack-app` through `planner`'s Phase 0 pick, copy `workspace/`'s
contents to the repo root now, and fill root `CLAUDE.md`'s
`{{CORE_SECTION}}` from this package's `CLAUDE.core.md`. Skip whichever is
already done. By the end every file under `workspace/` is on disk.

### 4. Install and start local infra

```bash
pnpm install
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
docker compose up -d
```

Two env files, because the apps load env from different places. The root
`.env` is `apps/api`'s (gitignored; `DATABASE_URL` matches
`docker-compose.yml`'s credentials). Without it `loadEnv()` fails its Zod
check when `apps/api` boots. `apps/web/.env.local` is Next's, loaded from
the app directory, so nothing in the root file reaches the browser. Without
it `NEXT_PUBLIC_API_BASE_URL` is `undefined`, the ts-rest client builds a
relative URL, and every hook 404s against Next's own dev server, an env bug
that looks like a routing bug.

`pnpm install` produces no lockfile changes. A diff means the shipped
`pnpm-lock.yaml` doesn't match `package.json`, a packaging bug (see **If
verification fails**).

### 4b. Brand the assets

`apps/web/public/` lands with neutral placeholders: `favicon.svg`,
`favicon.ico`, `apple-touch-icon.png`, and a 1200x630 `og-image.png`,
all written by `tools/brand-assets.mjs`. `apps/web/src/app/layout.tsx`
links them and carries the `og:*` and `twitter:*` tags. Regenerate them
with the project's name and brand color from planning intake:

```bash
pnpm brand-assets --name "<project name>" --color "<brand hex>" --background "<contrast hex>"
```

Omit a flag the intake did not decide. Set `NEXT_PUBLIC_SITE_URL` in `apps/web/.env.local` once the
deploy origin is known.

### 5. Verify

```bash
npx nx run-many -t typecheck,lint,test
npx nx format:write
```

Both must be clean: 0 errors and 0 warnings from the first, no diff from
the second. The copy is proven by running the same gate every other step
runs.

`lefthook.yml` came with the copy and lefthook's postinstall ran
`lefthook install -f` during step 4. `hedgehog status`'s `COMMIT GATE` line
reads `active` only when the hooks exist, were generated with
`assert_lefthook_installed: true`, and the binary resolves; otherwise it
names the repair (`src/db/gate.mjs`). Also check the hook resolves to the
project's pinned local lefthook (`.git/hooks/` resolving into
`node_modules/`) rather than a global Homebrew shadow.

### 6. Commit

```
feat(config): workspace + shared config
```

One commit for all of core, landed as a verified copy.

## If verification fails

A clean copy of `workspace/` that fails typecheck/lint/test or needs a
lockfile change means the shipped template is broken. Stop and report which
target failed and its error; the template is fixed upstream and shipped as
a new package version.

## Constraints

- Run once per project, always as `hedgehog-bootstrap`'s first move.
- Add-on checks belong in `hedgehog-bootstrap`; this skill is identical
  across projects.
- Domain schema, contracts, and `libs/<module>/*` content are Phase A,
  after every Bootstrap box is checked.
