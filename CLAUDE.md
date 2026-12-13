# CLAUDE.md

Engineering Evolution Challenge (BRAINR): a React 19 + TypeScript + Vite app for the factory floor.
The goal is to evolve it so forms are described by data (schemas). Read README.md for the brief.

## Commands
- `npm run dev`: app at http://localhost:5173
- `npm test`: Vitest + Testing Library (run before saying a task is done)
- `npm run build`: type check + build (must pass, with no errors)

## Architecture
- `src/mock-server/` IS THE BACKEND. Frontend code must never import from it.
  The frontend talks to it only through `fetch`, via `src/api/`.
- Any new or changed endpoint must be documented in `docs/api.md` and covered in `src/mock-server/routes.test.ts`.
- Screens are described by schemas (from `GET /api/forms/:id`) and rendered by `SchemaForm`.
  Do not write a component per screen.
- Field types live in the field registry. A new type means one new component plus one registry entry,
  without changing the renderer.
- Backend error formats differ per endpoint (a known issue that won't be fixed). Turn them into
  `SubmitError` in `src/api/errors/` adapters. Components never read raw error bodies.

## Folder layout
- `src/app/`: app shell, navigation
- `src/api/`: HTTP client, error adapters, API types
- `src/forms/`: schema types, `SchemaForm`, field registry
- `src/forms/fields/`: one file per field type
- `src/shared/`: small pure helpers (dates, etc.)

## Code style
- TypeScript strict. No `any`: use `unknown` and narrow it. Check network data before trusting it.
- Function components and hooks only. Named exports, no default exports.
- One component per file; the file name matches the component (`DateField.tsx`).
- Keep components presentational: data fetching and submit logic go in hooks (`useFormSchema`, `useSubmit`).
- Prefer discriminated unions to boolean flags for state (`{ status: 'idle' | 'saving' | 'error' ... }`).
- Small pure functions for logic (adapters, default values, merging client changes), so they're easy to unit test.
- No premature abstraction: add an option or a generic only when a second real use needs it.
- Don't duplicate helpers: check `src/shared/` first (e.g. `todayIso`).
- Comments explain *why*, not *what*. Leave no commented-out code.

## Styling
- Use the CSS variables in `src/styles.css` (the BRAINR design system). No hardcoded colors.
- Plain CSS classes, no CSS-in-JS. Visual design isn't graded: keep it simple.

## Accessibility and UX
- Every input has a `<label>`. Field errors are linked with `aria-describedby` and set `aria-invalid`.
- Errors that belong to no field or come from a conflict (409) go in a `role="alert"` banner.
- Disable submit while saving, and clear a field's error when the user edits it.

## Tests
- Test behavior, not implementation: query by role/label (`getByRole`, `getByLabelText`), never by class.
- Each error adapter has unit tests for both backend formats.
- Both original screens (Production Order, Quality Inspection) must keep working, with tests that prove it.
- Tests use the mock server (installed in `src/test/setup.ts` with zero latency). Don't mock `fetch` by hand.

## Dependencies
- Ask before adding a library, and say what it replaces and why. The default answer is no.

## Working rules
- Make small changes you can review, in the order of the plan. One concern per commit.
- After changes: `npm test` and `npm run build` must both pass.
- When you make an architecture decision or trade-off, add a short entry to `DECISIONS.md`
  (context → decision → alternatives considered → what's still to do).
