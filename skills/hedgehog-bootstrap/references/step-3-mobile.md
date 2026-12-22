# Bootstrap step 3: apps/mobile

Open this file when `.hedgehog/addons.yaml` turns the Mobile add-on on.

### 3. `apps/mobile` — Expo shell *(Mobile add-on only)*

Mobile's packages are pinned in `addon-versions.json` at the workspace
root rather than root `package.json`, since Expo's native build matrix has
no place in a project without `apps/mobile`. Read each version from that
file so this step installs what the core was last gated against:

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

`-w` is required in a pnpm workspace (`ERR_PNPM_ADDING_TO_ROOT`).

`@nx/expo:app` generates `apps/mobile/src/test-setup.ts` with an untyped
`defineGlobal` helper, a `TS7006` error under `strict: true`, so
`mobile:typecheck` fails until it is annotated:

```ts
const defineGlobal = (name: string, value: unknown) => {
```

Make that edit before the step's commit. `nx-migrate.yml`'s add-on gate
applies the same annotation, so both stop being needed when `@nx/expo`
ships the types.

`@nx/expo`'s pin is identical to every other `@nx/*` entry in root
`package.json`; Nx needs a version-identical plugin matrix and a mismatch
fails at generator time. If they have drifted, fix `addon-versions.json`.

`@nx/expo:app` defaults `--unitTestRunner` to `none`. Pass it, or
`apps/mobile` has no `test` target and the `screen` layer's verify fails on
a missing target.

React Native Reusables is a copy-you-own-the-code CLI like `apps/web`'s
ShadCN: `init` wires NativeWind and the `@/*` alias into
`apps/mobile/tsconfig.json`; `add` copies component source into
`apps/mobile/src/components/ui/`. `button` and `text` are what the
`screen` generator's mobile output imports; `front-end-eng` adds others the
same way at the same pinned CLI version.

Edit `init`'s generated theme (`tailwind.config.js` colors, light/dark) to
match `apps/web`'s base theme, so one identity spans platforms. Tag:
`scope:mobile`. `eslint-base.js` already ships its `depConstraints` entry.

**Set the `screen` generator's platform default to both.** The generator
defaults to `web`; this step widens it. Add a `generators` entry to root
`nx.json`:

```json
"generators": {
  "./tools/generators:screen": {
    "platforms": "web,mobile"
  }
}
```

so every module's `screen` task runs against both platforms without a
`--platforms` flag.

**Extend the `screen` layer in root `core.yaml` to cover mobile.** The
shipped layer is web-only because `apps/mobile` exists only after this
step:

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

The third scope entry is the mobile route file: Expo Router resolves
routes only under `src/app/`, so the mobile output has a thin route
re-export there beside the screen/form/spec under `src/{module}/`. Both
paths are in scope or `hedgehog verify` flags the route file on every
module. The commit message drops the `-web` suffix because the layer now
covers both platforms.

Then run `hedgehog plan --recompile`: `planner` compiled every module's
tasks already, so the edit reaches not-yet-started `screen` tasks only that
way (`hedgehog status`'s DRIFT section names them until it runs). Show the
output: one updated `*-SCREEN` task per module, nothing skipped.

Commit: `feat(mobile): expo shell + base theme`
