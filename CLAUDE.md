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
- Screens are described by form definitions (`FormDefinition`, from `GET /api/forms/:id`) and rendered
  by `SchemaForm`. Do not write a component per screen. Per-client differences are merged on the backend
  (`src/mock-server/forms.ts`); the frontend never knows about clients.
- Field types live in the field registry (`src/forms/registry.ts`). A new type means one new file in
  `src/forms/fields/` (its component and its `FieldType`) plus one `registerFieldType` call, without
  changing `SchemaForm`, `SchemaField`, `values.ts`, `validation.ts` or `parse.ts`.
- A field of an unknown type shows a fallback (`UnsupportedField`); it never breaks the whole form.
- Backend error formats differ per endpoint (a known issue that won't be fixed). Turn them into
  `SubmitError` in `src/api/errors/` adapters. Components never read raw error bodies.

## Folder layout
- `src/app/`: app shell, navigation (tabs from `GET /api/forms`), `FormScreen`
- `src/api/`: HTTP client, `X-Tenant` header, `useResource`, error adapters
- `src/forms/`: definition types, `SchemaForm`, field registry, values, validation, runtime checks (`parse.ts`)
- `src/forms/fields/`: one file per field type: its component and its `FieldType`
- `src/shared/`: small pure helpers (dates, etc.)
- `src/mock-server/`: the backend: routes, form definitions, per-client changes

## Code style
- TypeScript strict. No `any`: use `unknown` and narrow it. Check network data before trusting it.
- Function components and hooks only. Named exports, no default exports.
- One component per file; the file name matches the component (`DateInput.tsx`). A field type's file also
  exports its `FieldType` object (`dateFieldType`).
- Keep components presentational: data fetching and submit logic go in hooks (`useFormDefinition`, `useSubmit`).
- Prefer discriminated unions to boolean flags for state (`{ status: 'idle' | 'saving' | 'error' ... }`).
- Small pure functions for logic (adapters, default values, merging client changes), so they're easy to unit test.
- No premature abstraction: add an option or a generic only when a second real use needs it.
- Don't duplicate helpers: check `src/shared/` first (e.g. `todayIso`).
- Comments explain *why*, not *what*. Leave no commented-out code.

## Styling
- Use the CSS variables in `src/styles.css` (the BRAINR design system). No hardcoded colors.
- Plain CSS classes, no CSS-in-JS. Visual design isn't graded: keep it simple.

## Accessibility and UX
- Every input has a `<label>`; a radio group is a `<fieldset>` with a `<legend>`. Field errors are linked
  with `aria-describedby` and set `aria-invalid`.
- Errors that belong to no field or come from a conflict (409) go in a `role="alert"` banner.
- Disable submit while saving, and clear a field's error when the user edits it.

## Tests
- Test behavior, not implementation: query by role/label (`getByRole`, `getByLabelText`), never by class.
- Each error adapter has unit tests for both backend formats.
- Both original screens (Production Order, Quality Inspection) must keep working, with tests that prove it.
- Tests use the mock server (installed in `src/test/setup.ts` with zero latency). Don't mock `fetch` by hand, except
  for failures the mock server can't produce (network errors, bodies that aren't JSON), and say so in the test.

## Dependencies
- Ask before adding a library, and say what it replaces and why. The default answer is no.

## Working rules
- Make small changes you can review, in the order of the plan. One concern per commit.
- After changes: `npm test` and `npm run build` must both pass.
- When you make an architecture decision or trade-off, add a short entry to `DECISIONS.md`
  (context → decision → alternatives considered → what's still to do).
