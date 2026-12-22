---
name: link-workspace-packages
description: 'Link workspace packages in the Hedgehog pnpm monorepo. USE WHEN: (1) you just created or generated new packages and need to wire up their dependencies, (2) code imports from a sibling package and needs it added as a dependency, (3) you get resolution errors for workspace packages like "cannot find module", "failed to resolve import", "TS2307", or "cannot resolve". DO NOT patch around with tsconfig paths or manual package.json edits - use pnpm''s workspace commands to fix actual linking.'
---

# Link Workspace Packages

Package names are plain and unscoped (`db`, `contracts`, `hooks`, `config`, each module's `libs/<module>/repository` and `libs/<module>/service`), not `@org/*`.

Add dependencies between packages in the workspace using pnpm's `workspace:` protocol — symlinks are only created when a dependency is explicitly declared this way.

## Workflow

1. Identify consumer package (the one importing) — e.g. `apps/api`
2. Identify provider package(s) (being imported) — e.g. a module's `libs/<module>/service`
3. Add the dependency:

   ```bash
   # From consumer directory
   pnpm add <module>-service --workspace

   # Or with --filter from anywhere
   pnpm add <module>-service --filter api --workspace
   ```

   Result in `package.json`:

   ```json
   { "dependencies": { "<module>-service": "workspace:*" } }
   ```

4. Verify the symlink in the consumer's `node_modules/<package>`.

"Cannot find module" means the consumer's `package.json` lacks the
dependency: add it as above and run `pnpm install`. pnpm does not hoist, so
a package resolves only when declared explicitly.
