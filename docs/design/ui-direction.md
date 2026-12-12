# UI direction: warm, family, food-themed

Status: for approval. Issue #2 (UI-1).

## 1. Goal

"Eat with Mike" should feel like a family recipe box: warm, tidy, easy to use with one hand in the kitchen, and
just as good on a desktop. We get there by restyling what exists, screen by screen, without changing how the app
works.

## 2. Where we are

Checked on `develop` at the time of writing.

- **Tailwind 3.4**, `darkMode: ['class']`. `tailwind.config.js` maps 13 HSL tokens (`background`, `foreground`,
  `card`, `primary`, `secondary`, `muted`, `border`, `input`, `ring` and the `-foreground` pairs) and `--radius`.
  There are no `destructive`, `accent` or font tokens, and no web font is loaded.
- **shadcn primitives**: only `button`, `card` and `input` in `src/shared/components/ui`. Button sizes are 36px
  (default), 32px (`sm`) and 40px (`lg`); the input is 36px with `text-sm`. Button is imported in 11 files, Input
  in 7, Card in 3.
- **Classes**: 274 `className=` uses in 18 `.tsx` files. 26 hard-coded `red-*` classes in 11 files. 34 small sizes
  (`h-7`/`h-8`/`h-9`, `w-8`, `text-[10px]`/`text-[11px]`) in 10 files.
- **Navigation**: `AppHeader` (pill tabs from 640px, about 28px tall) and `AppNavBottom` (in `AppNav.tsx`) are
  rendered by hand in `RecipesPage`, `FoodsPage` and `PlacesPage` only. `src/routes/index.tsx` has no layout
  route, so detail, form and login pages have no navigation at all.
- **Theme**: `applyTheme` runs only in `AppHeader`'s `useEffect`. Opening a detail page directly with dark stored
  renders light, and nothing applies the theme before first paint.
- **Contrast**: `--primary` (14 88% 57%) with its foreground (48 100% 98%) measures **3.22:1**. That fails AA
  (4.5:1) for button text.
- **Content gap**: `Recipe` has `ingredients` and `instructions`, but no page shows or edits them.
- **Build size** (`npm run build`, Vite 5.4, measured on this branch):

| File                     |      Raw |     Gzip |
| ------------------------ | -------: | -------: |
| `index-*.css`            |  17.8 kB |   4.2 kB |
| `index-*.js` (app)       | 450.8 kB | 134.8 kB |
| `pdf-*.js` (jsPDF chunk) | 392.5 kB | 129.6 kB |
| `html2canvas.esm-*.js`   | 201.4 kB |  48.0 kB |
| `index.es-*.js`          | 150.7 kB |  51.6 kB |
| `purify.es-*.js`         |  28.2 kB |  10.6 kB |
| `index.html`             |   0.5 kB |   0.3 kB |

## 3. Options compared

|                  | A. Keep Tailwind 3, restyle the shadcn tokens                                                    | B. Plain CSS (CSS Modules or one token stylesheet)                                                    | C. Another UI library                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Look             | Fully reachable: tokens, radius, shadow, fonts and the three primitives drive nearly everything. | Fully reachable, total control.                                                                       | Fast start, but each library has its own look; making it warm and family-like means overriding its theme. |
| Bundle           | No new JS. Two font packages (latin only, self-hosted).                                          | Slightly smaller CSS; could drop `tailwind-merge`, `clsx`, `class-variance-authority`.                | Adds a runtime. Whole-package figures below.                                                              |
| Migration effort | Smallest. Components keep their classes; change tokens, then primitives, then screens.           | Largest. Rewrite all 274 `className=` uses, about 15 module files, and the styling rule in CLAUDE.md. | Large. Replace the three primitives and every caller, and learn a second theming system.                  |
| Long-term upkeep | Same conventions as today. Tailwind 4 upgrade stays possible later.                              | Own all the CSS, with no shared vocabulary for new contributors.                                      | Follows the library's major versions and breaking changes.                                                |

Option C, whole-package minified and gzipped sizes from the bundlephobia API (`/api/size`), looked up on
2026-12-07. These are upper bounds: apps import only what they use, and tree-shaking was **not measured**.

| Library                           | Version |                 Minified |     Gzip |
| --------------------------------- | ------- | -----------------------: | -------: |
| Mantine (`@mantine/core`)         | 9.9.0   |                 677.7 kB | 204.3 kB |
| Radix Themes (`@radix-ui/themes`) | 3.3.0   |                 233.8 kB |  63.0 kB |
| MUI (`@mui/material`)             | 9.6.0   |                 577.7 kB | 164.3 kB |
| daisyUI                           | 5.8.3   | 311.6 kB (package files) |  50.2 kB |

daisyUI is a Tailwind plugin, so its figure is the package, not what ships to the browser; the shipped CSS size is
not measured. Radix Themes also ships its own stylesheet, not included in its figure.

Out of scope: upgrading to Tailwind 4. It can happen later and does not conflict with A.

## 4. Recommendation (for approval)

**Option A.** The look is reachable through tokens plus three primitives, so almost every screen changes by
restyling a handful of shared files. It adds no new JS, has the smallest migration, keeps the conventions in
CLAUDE.md, and ships screen by screen, so the app is never half-broken.

## 5. Visual direction (for approval)

### Palette

HSL values go into `src/index.css` as the existing CSS variables. Ratios are WCAG 2.x contrast computed by a
script (relative luminance from the HSL values below). Targets: text 4.5:1, large text, UI boundaries and the
focus ring 3:1.

**Light**

| Token                      | HSL         | Role                                  | Contrast                             |
| -------------------------- | ----------- | ------------------------------------- | ------------------------------------ |
| `--background`             | 40 50% 96%  | cream page                            | `foreground` on it 13.91             |
| `--card`                   | 40 60% 99%  | cards                                 | `foreground` on it 14.68             |
| `--foreground`             | 25 30% 15%  | espresso text                         | see above                            |
| `--primary`                | 8 72% 44%   | tomato                                | on `background` 5.15, on `card` 5.44 |
| `--primary-foreground`     | 40 60% 98%  | text on tomato                        | on `primary` 5.35                    |
| `--secondary`              | 75 25% 35%  | olive                                 | on `background` 4.98                 |
| `--secondary-foreground`   | 40 60% 98%  | text on olive                         | 5.17                                 |
| `--accent`                 | 38 80% 88%  | honey (active tab, placeholder)       | `accent-foreground` on it 9.35       |
| `--accent-foreground`      | 25 40% 22%  | wood text on honey                    | see above                            |
| `--muted`                  | 38 35% 90%  | quiet surface                         | `muted-foreground` on it 5.64        |
| `--muted-foreground`       | 25 18% 35%  | secondary text                        | on `background` 6.41, on `card` 6.77 |
| `--border`                 | 30 25% 82%  | decorative card edges                 | 1.40 (decorative only)               |
| `--input`                  | 30 20% 50%  | field, chip and button outlines       | on `background` 3.49, on `card` 3.68 |
| `--destructive`            | 350 72% 32% | deep wine red                         | on `background` 8.59, on `card` 9.07 |
| `--destructive-foreground` | 0 0% 100%   | text on destructive                   | 9.22                                 |
| `--ring`                   | 8 72% 44%   | focus ring                            | on `background` 5.15, on `card` 5.44 |
| `--shadow`                 | 25 40% 20%  | card shadow tint, used at 10% opacity | n/a                                  |

**Dark**

| Token                      | HSL         | Role                                  | Contrast                             |
| -------------------------- | ----------- | ------------------------------------- | ------------------------------------ |
| `--background`             | 25 15% 10%  | warm charcoal                         | `foreground` on it 15.02             |
| `--card`                   | 25 14% 14%  | cards                                 | `foreground` on it 13.36             |
| `--foreground`             | 40 40% 92%  | cream text                            | see above                            |
| `--primary`                | 10 80% 62%  | lighter tomato                        | on `background` 5.61, on `card` 5.00 |
| `--primary-foreground`     | 25 40% 10%  | dark text on tomato                   | on `primary` 5.58                    |
| `--secondary`              | 75 22% 62%  | light olive                           | on `background` 7.92                 |
| `--secondary-foreground`   | 25 15% 10%  | text on olive                         | 7.92                                 |
| `--accent`                 | 38 60% 25%  | dark honey                            | `accent-foreground` on it 6.92       |
| `--accent-foreground`      | 40 60% 90%  | cream on honey                        | see above                            |
| `--muted`                  | 25 12% 19%  | quiet surface                         | `muted-foreground` on it 6.15        |
| `--muted-foreground`       | 35 20% 68%  | secondary text                        | on `background` 8.22, on `card` 7.32 |
| `--border`                 | 25 12% 24%  | decorative card edges                 | 1.62 (decorative only)               |
| `--input`                  | 25 12% 50%  | field, chip and button outlines       | on `background` 4.43, on `card` 3.94 |
| `--destructive`            | 352 80% 72% | light wine red                        | on `background` 6.76, on `card` 6.01 |
| `--destructive-foreground` | 0 0% 8%     | text on destructive                   | 7.11                                 |
| `--ring`                   | 10 80% 62%  | focus ring                            | on `background` 5.61, on `card` 5.00 |
| `--shadow`                 | 0 0% 0%     | card shadow tint, used at 10% opacity | n/a                                  |

Notes:

- Decorative `--border` stays soft. Anything that marks an interactive boundary (inputs, chips, ghost buttons)
  uses `--input`, which passes 3:1.
- Destructive is a wine red that sits well away from tomato. It is never colour alone: always an icon and
  explicit wording ("Delete recipe", "We couldn't save").
- Values are a starting point to tune by eye; any change must keep every pair above its target.

### Type

- **Fraunces** (display, variable, OFL) for headings and the brand; **Nunito** (body, OFL) for everything else.
- Self-hosted with `@fontsource-variable/fraunces` and `@fontsource-variable/nunito`, **Latin and Latin Extended
  subsets**, `font-display: swap`. Latin Extended keeps Czech dish names in the brand fonts.
- Body 16px. Inputs 16px (prevents iOS zoom on focus). Nothing under 12px.

### Shapes

- Card radius 1rem; pill buttons, chips and tabs; soft shadows tinted with the wood colour, not grey.
- 44px minimum touch targets on everything tappable.

### Imagery

- User food photos stay the hero of every card.
- A recipe or place with no photo gets a warm honey-tinted placeholder with a bowl illustration.
- Empty states use small spot illustrations built from lucide icons. No third-party art, so no licence risk.

### Tone

Warm, short, first person plural. No jokes in errors. Every error offers a retry.

| Where                  | Today                                                            | Proposed                                                 |
| ---------------------- | ---------------------------------------------------------------- | -------------------------------------------------------- |
| Empty recipes, visitor | "No recipes yet. Create your first one." (visitors can't create) | "No recipes yet. Log in to add the first one."           |
| Empty recipes, owner   | same                                                             | "No recipes yet. Add the first one." with an Add button  |
| Load failure           | "Could not load recipes."                                        | "We couldn't fetch the recipes." with a Try again button |
| End of list            | nothing                                                          | "That's every recipe, for now."                          |
| Loading                | "Loading recipes..."                                             | skeleton cards in the shape of the content               |

## 6. Layout and navigation

- **Phone (under 768px)**: bottom tab bar (Recipes, Foods, Places) on every non-form page, with
  `env(safe-area-inset-bottom)` padding. The Add action is a floating button above the tab bar, within thumb
  reach. Forms get a sticky Save/Cancel bar at the bottom instead of the tab bar.
- **From 768px**: top header with the brand, tabs (44px tall) and the Add button.
- **One app shell**: a layout route renders the header, nav and an `<Outlet />`, replacing the per-page headers.
  Every route, including detail, form and login, gets navigation. The theme start-up bug is fixed
  separately in T1 (section 8).

## 7. Mockup

`docs/design/mockups/index.html` shows the recipe list at 360, 768 and 1280px, in light and dark. Run
`npm run dev` and open `/docs/design/mockups/index.html`. Each frame loads `recipes.html` (dark with
`recipes.html#dark`), which you can also open on its own and resize.

Look at:

- Header with tabs from 768px; bottom tab bar and floating Add button below it.
- Search, collapsible tag chips (44px), and the card grid: 1, 2 and 3 columns.
- Favourite and edit buttons (44px) over the photo; one card with the missing-photo placeholder.
- The empty-state panel and the error panel with a retry button.
- Focus ring (use Tab), and that nothing scrolls sideways at 360px.

The mockup loads Fraunces and Nunito from Google Fonts as a viewing aid only. The app will self-host them.

## 8. Rollout

Draft issues, in order. Every screen or component issue shares these criteria:

- Checked at 360, 768 and 1280px in both themes.
- No horizontal scroll and no overflowing text.
- Touch targets of at least 44px on whatever the issue touches.
- AA contrast.
- `npm run lint`, `npm run format:check`, `npm run build` and `npm test` pass.
- Login, image upload and recipe PDF export still work.

### Wave 0 (parallel)

- **R2, chore: split `RecipeFormPage.tsx`** (374 lines) without behaviour change, for example by extracting a
  `RecipeImageField`. Criteria: each file at most 300 lines, aiming for about 150; create, edit, image upload,
  remove image and cancel behave as before; no style changes.
- **R3, chore: split `PlaceFormPage.tsx`** (380 lines), same approach (for example a `PlaceImageField` in
  `src/features/places/components`) and the same criteria.
- The shared criteria above do not apply to R2 and R3, which are pure splits.
- Bug #7 (editing a recipe or place resets fields the form doesn't send) is already filed. Not redrafted here.

### Wave 1

- **T1, feat: warm tokens, fonts and theme start-up.**
  Files: `src/index.css`, `tailwind.config.js` (add `destructive`, `accent`, font families, warm shadow),
  `index.html` (`theme-color` meta for light and dark, `viewport-fit=cover`), `src/main.tsx` (apply the stored or
  system theme before render), `src/shared/theme/theme.ts`, `package.json` and lock (`@fontsource-variable`).
  Criteria: tokens match section 5; the contrast table passes; opening `/recipes/:id` directly with dark stored
  renders dark with no light flash; fonts are self-hosted, latin only, with swap; the font size impact on the
  build is recorded in the PR.

### Wave 2 (parallel)

- **W2a, feat: restyle the ui primitives.** Button 44px by default, pill shape, `destructive` and `ghost`
  variants, visible focus ring. Input 44px with 16px text. Card per section 5. Add `ui/badge.tsx`,
  `ui/textarea.tsx` and `shared/components/EmptyState.tsx`. Existing callers compile unchanged.
- **W2b, feat: app shell layout route (structural, needs approval).** New `shared/components/AppShell.tsx` with
  `<Outlet />`; changes to `AppHeader.tsx`, `AppNav.tsx` and `routes/index.tsx`; remove the per-page header and
  nav from `RecipesPage`, `FoodsPage` and `PlacesPage`. The Add target comes from the active section. Header and
  nav appear on every route including detail, forms and login. Safe-area padding. 44px header tabs. Login and
  logout redirects still work. **W2b must merge before wave 3.**

### Wave 3 (parallel, no shared files)

- **S1, recipes list**: `RecipesPage`, `RecipeList`, extracted `RecipeFilters`. Matches the mockup, guest vs owner
  empty state, error with retry, Export PDF still works, no `red-*` classes.
- **S2, recipe detail**: `RecipeDetailPage`. Delete uses `destructive`; loading and not-found use the new tone.
- **S3, recipe form** (needs R2): labelled fields, destructive errors, sticky save bar on phone, restyled upload
  progress.
- **S4, places list**: `PlacesPage.tsx`, `PlaceList.tsx`. Same card grid, favourite button and tags as the
  recipes list; guest vs owner empty state; error with retry; no `red-*`
  classes.
- **S5, place detail and dishes**: `PlaceDetailPage`, `DishManager`, `DishForm`.
- **S6, place form** (needs R3): `PlaceFormPage.tsx` and the components R3 extracts. Labelled fields,
  destructive errors, sticky save bar on phone, restyled upload progress; create, edit and image removal still
  work.
- **S7, foods and login**: `FoodsPage`, `FoodList`, `AuthPage`. Login still honours `?redirect=`.

### Wave 4

- **Q1, chore: responsive and contrast sweep.** `grep` for `(red|gray|slate)-\d` and `text-\[` in `src` returns
  nothing. Every route checked. README styling note updated. Any CLAUDE.md change needs owner approval.

### Unrelated follow-ups (not part of the redesign)

- Bring `features/recipes/api.ts` (607 lines) and `features/places/api.ts` (602) under 300 lines.
- Remove the unused Google Maps packages, or fix the CLAUDE.md mention. (done, #25)
- Replace `window.confirm` with a dialog.
- Optional branded PDF.
- Show and edit ingredients and steps (see below).

## 9. Out of scope

- A branded PDF: jsPDF keeps Helvetica. Export must keep working.
- The Tailwind 4 upgrade.
- Dialogs replacing `window.confirm`.
- Ingredients and steps on the detail page. The rollout restyles only what exists; showing and editing them is a
  separate future feature.
