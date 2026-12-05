---
description: Re-read the project rules and the files for the current kind of work, after /compact.
argument-hint: <area> (e.g. ui, data, api, tests, review, task)
---

# /reload

Area: $ARGUMENTS

1. Always read `CLAUDE.md`.
2. Then read the files for the closest area:
   - `ui` - `.claude/agents/implementer.md`, `src/features/places/components/PlaceList.tsx`
   - `data` - `.claude/agents/implementer.md`, `src/features/places/hooks.ts`
   - `api` - `.claude/agents/architect.md`, `src/features/places/api.ts` and its `types.ts`
   - `tests` - the Tests section of `CLAUDE.md`
   - `review` - `.claude/skills/review-rules/SKILL.md`, `.claude/agents/implementer.md`
   - `task` - the workflow command in use (`work-on.md` or `deliver.md`), `.claude/agents/implementer.md`
   - no match or empty - `.claude/agents/implementer.md`
3. Reply with one line: `Reloaded: CLAUDE.md + <area> files.`
