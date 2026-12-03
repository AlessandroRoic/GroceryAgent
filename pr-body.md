## Summary

Fixes TypeScript 7.x incompatibility with `vue-tsc@3.3.14` by downgrading to TypeScript 6.0.3 and adding necessary configuration overrides.

## Changes

- **TypeScript 7.0.2 → 6.0.3** in root and frontend `package.json` (vue-tsc requires `typescript: "<7"`)
- **`type-fest@5.9.0` override** in `pnpm-workspace.yaml` (required by `@testing-library/vue@8.1.0`)
- **`skipLibCheck: true`** in `frontend/tsconfig.json` (workaround for nested node_modules type conflicts)
- **`postcss-html@2.0.1`** added to root and frontend `package.json` (stylelint Vue support)
- **`hoistPattern: ["type-fest"]`** in `pnpm-workspace.yaml` (deduplication)

## Testing

All `pnpm run check` stages pass:

- ✅ `format:check`
- ✅ `lint` (oxlint + eslint + stylelint)
- ✅ `typecheck` (tsc + vue-tsc)
- ✅ `test` (backend node:test + frontend vitest)
- ✅ `build` (backend tsc + frontend vite)
- ✅ `test:browser` (playwright)

## Related Issue

Closes #82
