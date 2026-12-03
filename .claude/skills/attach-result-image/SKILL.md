---
name: attach-result-image
description: Screenshot the finished UI result and attach it to the feature's PRD under "Final result". Use after a grill-me session and the code implementation are done, for any user-facing change, or when asked to screenshot the result.
---

Run this once the PRD exists (write-prd) and the code is implemented and passing. Skip for backend-only changes.

1. Find the PRD: `specs/prd-NNN-<slug>.md` for this feature.
2. Write a temporary spec `e2e/tests/tmp-shot.spec.ts` using the `test` fixture from `./fixtures` (signed-in `page`, `create` for data). Arrange only what the screenshot needs with `create`, set a fixed viewport (desktop `1280x900`; add `375x800` for layout changes that matter on mobile), `page.goto` the route, wait for a visible element from the feature, then `page.screenshot({ path: "../specs/images/prd-NNN-<what>.png", fullPage: true })`.
3. Run `npm --prefix e2e test -- tmp-shot`, then delete the temporary spec. Never commit it.
4. Open the PNG with the view tool and check it shows the intended result (no spinner, error toast or empty state). Retake if not.
5. Append to the PRD, replacing any existing section:

```markdown
## Final result
<one line: viewport and theme>

![<alt text>](images/prd-NNN-<what>.png)
```

6. Tell the user the PRD and image paths.

Rules: images live in `specs/images/` and are named `prd-NNN-<what>.png`; use synthetic data only (see `CLAUDE.md` Testing); light mode unless dark mode is the feature.
