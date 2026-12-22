# Bootstrap step 3: apps/mobile

Open this file when `.hedgehog/addons.yaml` turns the Mobile add-on on.

### 3. `apps/mobile` — Expo shell *(Mobile add-on only)*

Skip this step entirely if Mobile isn't on for this project (check
`.hedgehog/addons.yaml`) — don't scaffold speculative infra. If skipped,
say so plainly and move on — same pattern as Auth (step 1) and Queue
(step 2) when their add-on is off.

Mobile's packages are pinned in `addon-versions.json` at the workspace
root, not named inline here and not declared in root `package.json` —
Expo pulls a native build matrix that has no business in a project that
never scaffolds `apps/mobile`. Read every version from that file rather
than typing one, so this step installs what the core was last gated
against:

```bash
NX_EXPO=$(node -p "require('./addon-versions.json').mobile['@nx/expo']")
NATIVEWIND=$(node -p "require('./addon-versions.json').mobile.nativewind")
RNR=$(node -p "require('./addon-versions.json').mobile['@react-native-reusables/cli']")

pnpm add -w -D "@nx/expo@$NX_EXPO"
pnpm add -w "nativewind@$NATIVEWIND"

npx nx g @nx/expo:app apps/mobile --unitTestRunner=jest

npx "@react-native-reusables/cli@$RNR" init
npx "@react-native-reusables/cli@$RNR" add button text
```

`-w` is required: this is a pnpm workspace, and an add without it fails
with `ERR_PNPM_ADDING_TO_ROOT` rather than installing.

`@nx/expo:app` generates `apps/mobile/src/test-setup.ts` with an untyped
`defineGlobal` helper, which is a `TS7006` error under the core's
`strict: true` base tsconfig — `mobile:typecheck` fails on a fresh
scaffold until it is annotated:

```ts
const defineGlobal = (name: string, value: unknown) => {
```

Make that edit before the step's commit. `nx-migrate.yml`'s add-on gate
applies the same annotation, so the day `@nx/expo` ships the types both
stop being needed together.

`@nx/expo`'s pin is byte-identical to every other `@nx/*` entry in root
`package.json` — Nx requires its plugin matrix to be version-identical,
and a mismatch fails at generator time with a resolution error rather
than at install. If the pin and the `@nx/*` entries have drifted apart,
stop and fix `addon-versions.json` rather than installing anyway.

`@nx/expo:app`'s own default for `--unitTestRunner` is `none` — pass it
explicitly, or `apps/mobile` has no `test` target at all and the `screen`
layer's verify command below fails on a missing target rather than a
real test.

React Native Reusables ships as a CLI, same copy-you-own-the-code model
as `apps/web`'s ShadCN setup, not a plain npm dependency: `init` wires
NativeWind and the `@/*` path alias into `apps/mobile/tsconfig.json`
(matching `apps/web`'s own `components.json` alias); `add` copies the
named components' source into `apps/mobile/src/components/ui/`. `button`
and `text` are the two the `screen` generator's mobile output imports —
add any further components `front-end-eng` needs the same way, per
module, as it builds, at the same pinned CLI version.

Edit `init`'s generated theme (`tailwind.config.js` colors, light/dark)
to match `apps/web`'s base theme (landed by
`hedgehog-bootstrap-full-stack-app-core`) rather than its own default
palette — one visual identity across platforms, set once here rather
than drifting per-screen. Tag: `scope:mobile`.

`packages/config/eslint-base.js` already ships the `scope:mobile`
`depConstraints` entry — nothing to add there.

**Set the `screen` generator's platform default to both.** The generator
ships defaulting to `web` alone — this is the one Bootstrap step that
knows `apps/mobile` exists, so it's where the default widens. Add a
`generators` entry to root `nx.json`:

```json
"generators": {
  "./tools/generators:screen": {
    "platforms": "web,mobile"
  }
}
```

so every module's `screen` layer task runs the generator against both
platforms without each dispatch having to pass `--platforms` by hand.

**Extend the `screen` layer in root `core.yaml` to cover mobile.** The
shipped layer is web-only, because `apps/mobile` exists only on a project
that ran this step — which is now. This step is the one place that knows
both that the Nx `mobile` project exists and that its test target is real:

```yaml
  - id: screen
    depends_on: hook
    scope:
      [
        "apps/web/src/app/{module}/**",
        "apps/mobile/src/{module}/**",
        "apps/mobile/src/app/{module}.tsx",
        "docs/design/{module}.md",
      ]
    verify: "pnpm nx test web -- src/app/{module}/ && pnpm nx test mobile -- src/{module}/"
    commit: "feat({module}): screen"
```

The third scope entry is the mobile route file itself: Expo Router only
resolves routes under `src/app/`, so `screen`'s mobile output has a thin
route re-export there (mirroring `apps/web`'s own `page.tsx`) alongside
the screen/form/spec under `src/{module}/`. Both paths need to be in
scope, or `hedgehog verify` flags the route file as an unscoped write on
every module.

The commit message drops the `-web` suffix here because the layer now
covers both platforms, not just web.

Then run `hedgehog plan --recompile`. `planner` already compiled every
module's tasks before handing over, so the edit reaches the not-yet-started
`screen` tasks only through a recompile — `hedgehog status`'s DRIFT section
names them until it runs. Show the recompile output: it should list one
updated `*-SCREEN` task per module and skip nothing.

Commit: `feat(mobile): expo shell + base theme`
