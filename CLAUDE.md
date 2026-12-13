# lets-eat-2026

A React 19 + Vite single-page app for keeping recipes, places and their dishes, and a combined foods
list. React Query, react-hook-form + zod, Tailwind + shadcn/ui, light and dark themes.
Data comes from the server-strapi API (`api.mike-le.info`); deployed to Vercel.

## Commands

- `npm ci` - install dependencies
- `npm run dev` - run the app locally (Vite)
- `npm run lint`, `npm run format:check`, `npm run build` (runs `tsc -b`, then `vite build`) - the
  individual checks; `npm run format` fixes formatting
- `npm test` - run the tests once (Vitest)
- `npm run lint && npm run format:check && npm run build && npm test` - all of the above in order; must pass before a PR (the `/check` command runs it)

## Structure

```text
src/app/                 App and providers (React Query, theme, auth)
src/routes/              the router; create and edit routes are wrapped in RequireAuth
src/features/<feature>/  api.ts (Strapi calls), hooks.ts (React Query), types.ts, components/, pages/
                         features: auth, places, recipes, foods
src/shared/              auth token, app components, components/ui (shadcn), lib, theme
public/                  static assets
```

## Conventions

- Spell names out (`navigation`, not `nav`); common terms like `id`, `url` and short-lived locals are fine.
- No `utils` / `helpers` dumping grounds. A helper with one caller lives in the file that uses it.
- Use the type system the language offers; don't silence the type checker or linter without a
  one-line reason.
- Per feature: `api.ts` -> `hooks.ts` -> pages and components. Pages and components get server data
  through the feature's hooks; calls to the Strapi API live only in `api.ts` and the files it
  re-exports (`strapi.ts`, `uploads.ts`, `dishes.ts`). Build a change in that order. A backend
  change (schema, permissions) lands in server-strapi first. Those `strapi.ts` files may import the
  shared helper `src/shared/lib/strapiRequest.ts` (no Strapi URL of its own); nothing else in the app
  imports it.
- A feature never imports another feature's pages or components; its types and hooks are fine.
- The auth token is read and written only through `src/shared/auth/token.ts`.
- Examples: component `src/features/places/components/PlaceList.tsx`; data hook
  `src/features/places/hooks.ts`; API module `src/features/places/api.ts`; page
  `src/features/places/pages/PlacesPage.tsx`; form `src/features/places/pages/PlaceFormPage.tsx`.
- Imports use the `@/` alias for `src/`. Prettier: no semicolons, single quotes, trailing commas.
- Named exports only (config files excepted).
- Strict TypeScript: no `any`, no `as` casts except `as const` (partial mocks in tests excepted), no
  `@ts-ignore` / `@ts-expect-error` without a one-line reason.
- Components stay presentational where the feature separates them; server data and API calls live in
  the feature's hooks.
- `useMemo` / `useCallback` only for measurably expensive work or memoized children.
- Styling: Tailwind utility classes in the component, shadcn primitives from
  `src/shared/components/ui`, class merging with `cn()` from `src/shared/lib/utils`. Both themes use
  the CSS variables in `src/index.css`.
- Forms use react-hook-form with a zod schema through `@hookform/resolvers`.

## Branches and commits

- Never commit or push to `main`. All work goes through PRs against `develop`.
- Branch, commit and PR title formats: `.claude/templates/git/`.
- Never force-push, never skip hooks, never amend a pushed commit.

## Workflow

- One task, one branch in its own worktree, one PR.
- Read the closest existing example of what you're adding before writing it, and match its shape.
- Ask about blocking questions instead of guessing. Only an explicit approval starts the work.
- Merging is always mine. Nothing is ever pushed to `main` or `develop` directly.
- Report real results. Never say a check passed unless you ran it and saw it pass.
- Running the app: point it at temporary data, never the repo's real data files, and stop every
  process you started before you report. Never stop a process you didn't start.
- Single tasks run through `/work-on`: structural changes get a plan from the `architect` agent;
  the `implementer` builds; the `task-reviewer` reviews with `review-rules`, at most 3 rounds.
  Commit, push and PR only after my reply at each checkpoint.
- Small, local changes (1-3 files, nothing structural) run through `/quick-fix`: one `implementer` in a
  worktree, a diff review by the main session with `review-rules`, then the same commit checkpoint.
  Features, structural changes and unclear tasks use `/work-on`; several independent tasks use waves.
- `/audit` scans the codebase and drafts verified `SEC-`, `FIX-`, `REF-`, `DOC-` and `TEST-` issues.
- Sprints run through `/backlog` (or `/audit`), `/plan-waves` and `/deliver`: one `wave-implementer` per issue,
  reviewed by the `wave-reviewer` with `review-rules`, at most 2 rounds. Wave-implementers commit, push
  their own task branch and open draft PRs without asking; comments on issues and PRs follow
  `/deliver`.

## Tests

- The gate is lint, format check, build and `npm test`. Visual changes are also checked by running
  `npm run dev` and using the app in the browser.
- Tests sit next to the file they test, following the project's naming (`foo.ts` -> `foo.test.ts`, `Foo.tsx` -> `Foo.test.tsx`).
- New logic gets a test for the main path and at least one edge or failure case.
- Test behaviour through the public interface, not implementation details.
- Layers (default; setup-claude adapts them to the repo's tools):
  - unit: pure logic only;
  - integration: a module or screen used through its public interface, with external services
    (network, queues, third-party APIs) mocked at the boundary;
  - server: endpoints tested in-process against temporary data, never real files or databases;
  - end-to-end: a small smoke suite against the real app, added as its own task, not in every PR.
- Components, hooks and pages are tested with Testing Library through roles, labels and text, with
  MSW for calls to the Strapi API.
- jsdom doesn't apply CSS, so purely visual states (hover, focus styling, layout, dark theme) are
  checked by eye in the running app, not asserted in unit tests.
- Per feature: one test for the main success case and one for failure or an edge case. No snapshots,
  no tests of internal calls, no coverage targets.
- Never weaken, skip or delete a test to make it pass.

## Size

- The smallest change that fully solves the issue. No refactors outside it; list them as follow-ups.
- Aim for files around 100-150 lines.
- No code file (source, tests and styles alike) over 300 lines. Split it by responsibility. If
  there's a good reason to keep it whole (a list, a generated table), put a `large-file: <reason>`
  comment on its first line, in the file's comment syntax, and repeat the reason in the PR.
  A hook blocks commits and PRs that break this.

## Writing

- Docs, comments and PR text are short, plain and written for the team working on this product.
- Write about the product, not about how the work was organised.
