# Bootstrap step 1: packages/auth

Open this file when `.hedgehog/addons.yaml` turns the Auth add-on on.

### 1. `packages/auth` — Better Auth config *(Auth add-on only)*

```bash
npx nx g @nx/js:lib packages/auth --bundler=none --unitTestRunner=vitest
```

`better-auth` and `@thallesp/nestjs-better-auth` are already declared in
root `package.json` and resolved by `pnpm-lock.yaml`. Run no `pnpm add`
for either: an add resolves to whatever npm has today, which is the drift
the pin avoids.

Configure the Drizzle adapter against `packages/db`. Add
`BETTER_AUTH_SECRET: z.string().min(32)` to `packages/config/env.schema.ts`
now, and add a matching `BETTER_AUTH_SECRET=` line with a generated value
to the root `.env.example`; a schema entry without it crashes `loadEnv()`
on boot. Tag: `scope:auth`, `type:adapter`.

Also register the global auth guard (secure-by-default) on `apps/api`
against `packages/auth`; the root declaration already resolves
`@thallesp/nestjs-better-auth`. Add `scope:auth` to `apps/api`'s
`depConstraints` entry: the one exception to "api reaches things only
through ports", since auth is cross-cutting infra.

Commit: `feat(auth): better auth config + global guard`
