# Eat with Mike

A personal food journal: home recipes worth cooking again, and the restaurants and dishes worth going
back for. Anyone can browse; signing in unlocks adding and editing.

**Live:** [lets-eat-2026.vercel.app](https://lets-eat-2026.vercel.app)

## Features

- **Recipes** with ingredients, steps, prep and cook time, servings, tags and a photo
- **Places**: restaurants with address, rating, price level, visit date, tags and a cover photo
- **Dishes** per place, with their own photos and ratings
- **Foods**: every dish from every place in one searchable list
- Search, favourites and infinite scrolling on the recipe and place lists
- **PDF export** of the whole recipe collection as a printable cookbook
- Photos are compressed in the browser before upload
- Warm, family-recipe-box look in a light and a dark theme, following the system setting by default

## Tech stack

- **React 19** and **TypeScript**, built with **Vite**
- **TanStack Query** for server state and infinite lists
- **React Hook Form** with **Zod** validation
- **Tailwind CSS** with **shadcn/ui** primitives and **lucide** icons; **Fraunces** and **Nunito** fonts, self-hosted
- **jsPDF** for the cookbook export
- Backend: a self-hosted **Strapi 5** API (separate repository), with Strapi's local auth
- Hosted on **Vercel**

## Getting started

Prerequisites: Node.js 26 (see `.nvmrc`).

```bash
npm ci
npm run dev
```

The app talks to the production API; its address is set at the top of each feature's `api.ts`
(`src/features/*/api.ts`).

| Command                                   | What it does                              |
| ----------------------------------------- | ----------------------------------------- |
| `npm run dev`                             | Start the development server              |
| `npm run build`                           | Type-check and build for production       |
| `npm run lint`                            | Run ESLint                                |
| `npm run format` / `npm run format:check` | Format with Prettier, or check formatting |
| `npm test`                                | Run the tests once (Vitest)               |
| `npm run preview`                         | Preview the production build              |

## Project structure

```text
src/
├── app/                 app shell and providers (React Query, theme, auth)
├── routes/              routes; create and edit pages require sign-in
├── features/
│   ├── recipes/         api.ts, hooks.ts, types.ts, components/, pages/, pdf.ts
│   ├── places/          places and their dishes
│   ├── foods/           all dishes across places
│   └── auth/            sign-in and session
└── shared/              header, navigation, shadcn/ui primitives, theme, image compression
```

Each feature keeps the same shape: `api.ts` holds the API calls, `hooks.ts` wraps them in TanStack
Query, and pages and components only use the hooks.

## Styling

The look is a warm, food-themed palette (cream and espresso, tomato and olive accents) set as CSS
variables in `src/index.css` for both themes and mapped to Tailwind tokens in `tailwind.config.js`.
Components use the tokens (`bg-primary`, `text-muted-foreground`, `border-input`), never raw colour
classes such as `red-500` or `gray-200`, and never fixed pixel text sizes. Buttons and fields are at
least 44px tall. The reasoning and the palette's contrast ratios are in
[`docs/design/ui-direction.md`](docs/design/ui-direction.md).

## Quality

ESLint, Prettier, the TypeScript build and the Vitest suite (`npm test`) are the checks. Work is
planned, built and reviewed with the Claude Code workflow in [`CLAUDE.md`](CLAUDE.md) and `.claude/`.

## Deployment

A static single-page app on Vercel; `vercel.json` rewrites every route to `index.html`.
