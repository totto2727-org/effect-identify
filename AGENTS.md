# @totto2727/effect-identify

Minimal Effect v4 identifier schemas (`UserDefinedId`, `UUIDv4`) and prefixed UUIDv4 factory (`makePrefixedUUIDv4`), published as ESM-only via Vite+.

## Commands

Run from the repository root with Node.js 24, pnpm (`packageManager`), and `vp` on `PATH` (`nix develop` adds `nixfmt` and runs `vp config`):

- `vp install --frozen-lockfile`: Install locked dependencies.
- `vp run check`: Format, lint (`@totto2727/oxlint/preset/library`), and strict TypeScript check (`vp check`).
- `vp run fix`: Apply formatting and supported lint fixes (`vp check --fix`).
- `vp run test`: Run Vitest tests under `src/`.
- `vp run build`: Build ESM output and `.d.ts` declarations to `dist/` via `vp pack`.
- `vp run ci`: Run `check`, `test`, and `build` in parallel.

## Principles and boundaries

- Keep public exports in `src/identifiers.ts` limited to `UserDefinedId`, `UUIDv4`, `makePrefixedUUIDv4`, and `PrefixedUUIDv4`; keep the prefix decoder internal.
- Validate prefixes synchronously before constructing effects.
- Keep `SecureRandom.SecureRandom` as an explicit requirement on `make`; never provide a default layer or read global randomness inside the library.
- Keep `package.json` `exports["."]` aligned with `dist/index.d.ts` (`types` before `import`) and `dist/index.js`.
- Keep formatter/linter ignores synchronized with `.gitignore` via `@totto2727/gitignore-patterns` in `vite.config.ts`.
- Keep `pnpm-workspace.yaml` `minimumReleaseAge: 1440` (`minimumReleaseAgeStrict: true`) and Vite+ catalog/overrides intact.
- Keep `AGENTS.md` canonical (do not add `CLAUDE.md`) and keep scratch packs under ignored `tmp/`.
- Publication runs on pushes to `main` via `.github/workflows/publish.yml` (npm trusted publishing); do not modify workflows or trigger publication without explicit approval.
