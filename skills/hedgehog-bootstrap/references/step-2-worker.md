# Bootstrap step 2: apps/worker

Open this file when `.hedgehog/addons.yaml` turns the Queue add-on on.

### 2. `apps/worker` — BullMQ seam (Redis, no consumers yet) *(Queue add-on only)*

```bash
npx nx g @nx/node:app apps/worker
```

`bullmq` and `ioredis` are already declared in root `package.json` and
resolved by `pnpm-lock.yaml`, like Auth's packages: run no `pnpm add`.

Add a `redis` service to the root `docker-compose.yml` that
`hedgehog-bootstrap-full-stack-app-core` landed (Postgres-only) and
`REDIS_URL: z.string().url()` to `packages/config/env.schema.ts`, plus a
matching `REDIS_URL=` line in `.env.example` (`redis://localhost:6379`),
for the same `loadEnv()` reason as `BETTER_AUTH_SECRET`:

```yaml
  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'
    volumes:
      - redis-data:/data
```

(and add `redis-data:` under the top-level `volumes:` key.)

Provision the Redis connection and a `Queue` port with its BullMQ adapter
and no consumers. Call `loadEnv()` at the top of
`apps/worker/src/main.ts`. Tag: `scope:worker`.

`eslint-base.js` already ships the `scope:worker` `depConstraints` entry.
The BullMQ adapter's file name ends in `.adapter.ts` so the
port-discipline rules apply.

Commit: `feat(worker): bullmq seam, no consumers`
