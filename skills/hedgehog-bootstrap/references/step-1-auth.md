# Bootstrap step 1: packages/auth

Open this file when `.hedgehog/addons.yaml` turns the Auth add-on on.

### 1. `packages/auth` — Better Auth config *(Auth add-on only)*

Skip this step entirely if Auth isn't on for this project (check
`.hedgehog/addons.yaml`) — don't scaffold a credential store with no
login anywhere in scope. If skipped, say so plainly (per the `bootstrap`
agent's handling of conditional steps) and move on — `.hedgehog/addons.yaml`'s
`auth.on: false` entry is already the durable record, nothing further to
write — same treatment as an out-of-scope `apps/mobile`.

```bash
npx nx g @nx/js:lib packages/auth --bundler=none --unitTestRunner=vitest
```

`better-auth` and `@thallesp/nestjs-better-auth` are already declared in
root `package.json` and resolved by `pnpm-lock.yaml` — the core ships
them, so there is nothing to install here. Don't run `pnpm add` for
either: an add resolves against npm at whatever is latest today, which
is the drift this core pins them to avoid.

Configure the Drizzle adapter against `packages/db`. Add
`BETTER_AUTH_SECRET: z.string().min(32)` to `packages/config/env.schema.ts`
now (it doesn't exist in the core schema `hedgehog-bootstrap-full-stack-app-core`
landed), and add a matching `BETTER_AUTH_SECRET=` line with a generated
value to the root `.env.example` — a schema entry with no `.env.example`
line reproduces the exact `loadEnv()` crash-on-boot that
`hedgehog-bootstrap-full-stack-app-core`'s `DATABASE_URL` entry exists to prevent, just
for this var instead. Tag: `scope:auth`, `type:adapter`.

Also wire the global auth guard on `apps/api`: register the guard
(secure-by-default) against `packages/auth` — the root declaration
already resolves `@thallesp/nestjs-better-auth` for every project in the
workspace, so `apps/api` needs no add of its own. `apps/api`'s
`depConstraints` entry needs `scope:auth` added to its allowed
dependencies now — the one deliberate exception to "api reaches things
only through ports," since auth is cross-cutting infra, not a domain
module.

Commit: `feat(auth): better auth config + global guard`
