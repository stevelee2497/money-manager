---
name: write-prd
description: Convert a finished grill-me session into a PRD spec file at specs/<slug>.md. Use after a grill-me session ends, or when the user asks to write a PRD or spec from the conversation.
---

Run this at the end of a grill-me session (or when asked for a PRD). Turn the whole conversation into one PRD spec file.

1. Pick a short kebab-case slug from the feature name. Write to `specs/prd-NNN-<slug>.md`, where NNN is the next free 3-digit number (create the folder if missing). If the file exists, update it instead of creating a second one.
2. Use only decisions made in the conversation. Do not invent requirements. List anything unresolved under Open questions.
3. Record the answer that was agreed, not the back-and-forth. Keep the reasoning for non-obvious decisions in one line.
4. Follow the repo conventions in `CLAUDE.md` (backend, frontend, testing) when stating scope and constraints.
5. Tell the user the file path and show a 3-line summary.

## Template

```markdown
# <Feature name>

## Problem
Who is affected and what hurts today.

## Goals
- ...

## Non-goals
- ...

## Users and stories
- As a <user>, I want <action>, so that <outcome>.

## Requirements
### Functional
- ...
### Non-functional
- ...

## Design decisions
| Decision | Choice | Why |
|----------|--------|-----|

## API and data changes
Endpoints, request/response shapes, migrations. Omit if none.

## UI changes
Pages, components, states, mobile behaviour. Omit if none.

## Acceptance criteria
- [ ] ...

## Test plan
Backend and frontend cases to add (happy path, 401, validation 400, ownership 404).

## Open questions
- ...
```
