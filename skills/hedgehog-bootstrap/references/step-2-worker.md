# Bootstrap step 2: apps/worker

Open this file when `.hedgehog/addons.yaml` turns the Queue add-on on.

### 2. `apps/worker` — BullMQ seam (Redis, no consumers yet) *(Queue add-on only)*

Skip this step entirely if Queue isn't on for this project (check
`.hedgehog/addons.yaml`) — no operation in scope is long-running,
retried, or fanned out, so there's nothing for a queue to seam in for. If
skipped, say so plainly and move on — same treatment as an out-of-scope
`apps/mobile`.

```bash
npx nx g @nx/node:app apps/worker
```

`bullmq` and `ioredis` are already declared in root `package.json` and
resolved by `pnpm-lock.yaml` — same as Auth's packages above. Nothing to
install here; don't run `pnpm add` for either.

Add a `redis` service to the root `docker-compose.yml` that
`hedgehog-bootstrap-full-stack-app-core` landed (Postgres-only) and
`REDIS_URL: z.string().url()` to `packages/config/env.schema.ts` (it
doesn't exist in the core schema), plus a matching `REDIS_URL=` line in
`.env.example` (`redis://localhost:6379`) — same `loadEnv()`
crash-on-boot risk as `BETTER_AUTH_SECRET` above:

```yaml
  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'
    volumes:
      - redis-data:/data
```

(and add `redis-data:` under the top-level `volumes:` key.)

Provision the Redis connection and a `Queue` port shape (port + BullMQ
adapter, same pattern repositories use later) with no consumers — usage
is deferred (see Queue add-on, above). Call `loadEnv()` at the top of
`apps/worker/src/main.ts`. Tag: `scope:worker`.

`packages/config/eslint-base.js` already ships the `scope:worker`
`depConstraints` entry — nothing to add here. The BullMQ adapter's file
name ends in `.adapter.ts`, same convention repositories use, so
`eslint-base.js`'s port-discipline rules apply to it unchanged.

Commit: `feat(worker): bullmq seam, no consumers`
