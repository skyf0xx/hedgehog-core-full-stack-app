---
name: nx-generate
description: Run one of this core's own Nx generators to scaffold a domain-module layer. INVOKE when a claimed packet's LAYER SHAPE section names a `tools/generators:<layer>` command to run.
---

# Run Nx Generator

`tools/generators/` holds one generator per domain module layer (`schema`,
`contract`, `repository`, `service`, `controller`, `hook`, `screen`), and
every task packet names which to run and with what flags.
`hedgehog-loop`'s "Scaffolding a layer" owns the flag contract; this skill
covers invoking one.

## Steps

1. **Run the packet's command.** LAYER SHAPE prints it with `--module` and
   `--fields` filled in. Add `--no-interactive` when it runs unattended.

   ```bash
   nx g ./tools/generators:<layer> --module=<module> [--fields='<name:type,...>'] [--toggleField=<boolField>]
   ```

2. **Dry-run** (`--dry-run --no-interactive`) when the module name or flags
   are unusual enough to want the file list first.
3. **Read the generator source** (`tools/generators/<layer>/generator.ts`
   beside its `schema.json`) when a flag's effect is unclear; the schema
   doesn't show side effects such as barrel wiring, tag assignment, and
   module registration.
4. **Author the entity-specific delta** on top of the skeleton, per the
   packet's INTENT and RELEVANT RULES. A generated test file that needs
   replacing gets a meaningful replacement, since an empty suite fails
   `nx test`.
5. **Wire the new package.** A layer that is the first arrival in its
   package needs `pnpm install && pnpm nx sync` before verify can see it
   (`hedgehog-loop`, "First arrival in a package"). `link-workspace-packages`
   covers a dependency between two existing packages.
6. **Verify** with the packet's VERIFICATION command; `nx-run-tasks`
   covers anything it doesn't.
