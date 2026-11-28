# Plan: system design, version by version

## Goal

Publish the owner's system design interview solutions, written in Google Docs, in forms readers enjoy: an interactive essay, GitHub-readable notes, and a 60-second video per problem.
The text stays the owner's: Claude presents it and never solves the problems. The pipeline must repeat cheaply for each new problem.

## Plan

Pilot problem: 01, Design a News Feed. Each phase ends with the owner's review.

- [x] **Phase 1: Foundation.** Astro + MDX + React site, light and dark design tokens, diagram kit, glossary (29 terms), estimate formulas, deploy workflow, README, licenses.
  - Check: `npm test` passes, `npm run build` passes, screenshots at 1440 and 390 px in light and dark look right.
- [ ] **Phase 2: News Feed essay. IN PROGRESS:** built and reviewed ("good for now"); waiting on the owner.
  - [x] `/problems/news-feed/`: the doc's text word for word, personal lines removed, Sources kept, 25 glossary tooltips, table of contents.
  - [x] Diagrams for versions 1–4 on one shared layout with "new" tags and version tabs. Clicking a part opens a panel built only from doc facts.
  - [x] 5 checkpoints; widgets for v1 lookups, the v2 traffic jam, cursor paging and the cache walkthrough; the calculator; 7 flip cards.
  - [x] 5 margin-note slots. The deploy build fails while any is empty.
  - [x] Doc-sync tool, `scripts/fidelity.mjs`, and browser checks, `scripts/check-essay.mjs`.
  - [ ] The owner revises the doc; Claude syncs the page to it.
  - [ ] The owner writes or skips the 5 margin notes.
  - [ ] Stretch widgets: deferred to the backlog (interview clock, clarifying-questions chat, threshold-order timeline, hot-row heat map, rubric links).
  - Check: `npm test`; `npm run build`; `node check-essay.mjs` (44 checks); `node fidelity.mjs check news-feed` prints "In step with the doc"; screenshots at 1440 and 390 px, light and dark.
- [ ] **Phase 3: GitHub notes.** `problems/01-news-feed/README.md` with the four-version table and key numbers.
  - It also has the final design as an animated SVG exported from the kit, the follow-ups, sources and a link to the essay.
  - Plus a Mermaid core-entities diagram and a row in the landing README.
  - Check: the SVG animates and the Mermaid renders on github.com; every number traces to the doc.
- [ ] **Phase 4: 60-second vertical Short,** "Why your feed doesn't copy celebrity posts" (v2 weakness to v3 hybrid), in `video/`.
  - A script of about 150 words that uses only the doc's numbers; the owner approves it before rendering.
  - Kokoro voice (the owner picks from 2–3 samples), Remotion at 1080×1920 and 30 fps reusing the kit, captions burned in.
  - Output in `video/out/`: MP4, SRT, thumbnail, title and description.
  - Check: a whisper.cpp transcript matches the script; ffmpeg confirms duration and loudness; frames inspected at key moments; the owner does the final listen.
- [ ] **Phase 5: Repeatable pipeline.**
  - [x] `CLAUDE.md`, a first version written at the 2026-11-28 handoff.
  - [ ] `.claude/skills/present-problem/`, so the next problem is `/present-problem <doc link>`.
  - [ ] `concepts:` frontmatter feeding a concept index across problems.
  - Check: the skill turns a second problem's doc into an essay that passes the same checks.
- [ ] **Publish.** Create the public GitHub repo, push the branch as `main`, turn on Pages.
  - Check: the deploy workflow passes, which needs the margin notes; the live site and the READMEs render; "Ask" links open the repo's issues.

## Decisions

| Decision | Why | Rejected, and why |
| --- | --- | --- |
| Pilot formats: interactive essay, GitHub notes, 60-second Short | The owner chose them; the essay adds the most over a doc | Social pack, study tools, long video: deferred. Generative video (Sora, Veo): labels garble and diagrams change between frames. NotebookLM: Claude can't run it |
| Doc's teaching voice, word for word, plus the owner's margin notes | The owner chose it; every claim stays the owner's | Rewriting in another voice: the text would stop being the owner's |
| Present, don't solve: no technical claim the doc lacks | The owner's instruction | Filling gaps with Claude's own facts |
| v1 widget counts lookups instead of showing latency | The doc gives no time per lookup | A latency line crossing 500 ms, as first planned: an invented number |
| Part panels show only facts the doc states; gaps stay empty | Same rule; the owner fills gaps by editing the doc | Inferring field types, queue message fields, a Users table |
| One diagram kit: a pure view of (spec, beat, progress) | Site, SVG export and video share one look; new problems cost little | A separate drawing per medium |
| Clean diagram style | The owner picked it from two styles | Hand-drawn (rough.js): heavy hatching hurt legibility; removed |
| Strong color only for the write path (orange) and read path (blue) | Moving requests stay the strongest marks; the pair passes the colorblind check in both themes | Six strong component colors: they competed with the moving requests |
| Essays as an Astro content collection; the file name is the URL | Frontmatter is schema-checked; the home page lists problems | MDX files under `src/pages`: no schema, no listing |
| Margin notes in `site/src/data/notes/<problem>.yaml`; the CI build fails while any is empty | Keeps the owner's words apart; placeholders can't go live | Notes inside the MDX: mixes authors. A separate check script: could be skipped |
| Doc sync is manual, on request: fetch, diff, update, check | The doc is private in the owner's Drive; only Claude's connector reads it | Automatic sync in CI: no credentials. Publishing the doc: would expose personal lines |
| The doc's text and ID stay out of the repo (`drafts/` is gitignored) | The repo will be public | None |
| Free local voice (Kokoro) for the Short | The owner chose free | ElevenLabs (about $5+/month): possible later |
| Work committed on the branch `news-feed-pilot` | The rule is not to commit to the default branch | Committing to `main`; `main` is created at the first push |

## Current state (2026-11-28)

- **Works:**
  - The home page lists the essay, and `/problems/news-feed/` has every Phase 2 piece above.
  - Light and dark themes, keyboard use, reduced motion, and phone widths (diagrams scroll sideways).
- **Unfinished:**
  - The margin notes are empty, so the deploy build fails by design.
  - The stretch widgets are not built, and Phases 3–5 have not started.
  - There is no GitHub remote, and `main` has no commits.
- **Broken:** nothing known.
- **Build and test status, run 2026-11-28:**
  - `npm test`: 13 of 13 pass (9 estimate tests, 4 paging tests).
  - `npm run build`: passes, 2 pages.
  - `REQUIRE_NOTES=1 npm run build`: fails as designed, naming the 5 empty margin notes.
  - `node check-essay.mjs`: 44 of 44 pass.
  - `node fidelity.mjs check news-feed`: "In step with the doc": 431 of 446 sentences and cells word for word, 15 deliberately different.
- **Git:** branch `news-feed-pilot`; `9607661` holds the site and essay, and the handoff commit holds these files.
- **Files changed in Phase 2** (paths under `site/src/` unless shown):
  - Added:
    - `content.config.ts`, `content/problems/news-feed.mdx`, `pages/problems/[slug].astro`, `layouts/Essay.astro`, `styles/essay.css`
    - `components/diagrams/newsFeed.ts`
    - `components/kit/`: `LookupFanout.tsx`, `TrafficJam.tsx`, `PagingDemo.tsx`, `CacheWalkthrough.tsx`, `VersionedDiagram.tsx`, `MarginNote.astro`, `Wide.astro`, `Glossary.astro`, `Ask.astro`
    - `lib/paging.ts`, `lib/paging.test.ts`, `lib/notes.ts`, `data/notes/news-feed.yaml`
    - Outside `site/src/`: `scripts/fidelity.mjs`, `scripts/check-essay.mjs`, `docs/PLAN.md`, `CLAUDE.md`
  - Changed:
    - `components/kit/`: `model.ts`, `shapes.ts`, `DiagramView.tsx`, `FlowDiagram.tsx`, `Checkpoint.tsx`, `Calculator.tsx`, `kit.css`
    - `pages/index.astro`, `styles/global.css`, `styles/tokens.css`
    - Outside `site/src/`: `site/package.json`, `.github/workflows/deploy.yml`, `.gitignore`, `README.md`, `site/README.md`, `scripts/screenshot.mjs`, `scripts/package.json`
  - Removed: `pages/dev/` (review pages), `components/diagrams/newsFeedV2.ts`, and the `roughjs` and `@fontsource/patrick-hand` packages.

## Next steps

1. The owner revises the News Feed doc; Claude syncs the page (CLAUDE.md, "Syncing a revised doc").
2. The owner writes or skips the 5 margin notes, in `site/src/data/notes/news-feed.yaml` or in a "Margin notes" section of the doc.
3. Phase 3: GitHub notes for News Feed.
4. Publish: the owner answers the open questions, approves installing `gh`, and runs `! gh auth login`; then create the repo, push the branch as `main` and turn on Pages.
5. Phase 4: the Short.

## Open questions

- Licenses: CC BY 4.0 for text and diagrams, MIT for code. Confirm?
- Keep the series title "System design, version by version" and the home page's intro line, or change them?
- What is the repo's name? It will be public; should Discussions be on? "Ask" links go to Issues now.
- Margin notes: write all 5, skip some, or drop the feature?
- The feature backlog table also lives in a claude.ai doc, linked from Claude's project memory. Keep both, or move the backlog here?
- Which stretch widgets, if any, should be built?
- The panels can't show what the doc doesn't state: what a "new post" message carries, field types, where users are stored. Add these to the doc?
