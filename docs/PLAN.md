# Plan: system design, version by version

## Goal

Publish the owner's system design interview solutions, written in Google Docs, in forms readers enjoy: an interactive essay and a 60-second video per problem. Readers arrive through the GitHub repo, whose README leads to the essays.
The text stays the owner's: Claude presents it and never solves the problems. The pipeline must repeat cheaply for each new problem.

## Plan

Pilot problem: 01, Design a News Feed. Each phase ends with the owner's review.

- [x] **Phase 1: Foundation.** Astro + MDX + React site, light and dark design tokens, diagram kit, glossary (29 terms), estimate formulas, deploy workflow, README, licenses.
  - Check: `npm test` passes, `npm run build` passes, screenshots at 1440 and 390 px in light and dark look right.
- [ ] **Phase 2: News Feed essay. IN PROGRESS:** built, reviewed ("good for now"), synced to the revised doc, and published as an early preview on 2026-11-30; waiting on a friend's review and the margin notes.
  - [x] `/problems/news-feed/`: the doc's text word for word, personal lines removed except the byline's name, Sources kept, 32 glossary tooltips (36 terms), table of contents.
  - [x] Diagrams for versions 1–4 on one shared layout with "new" tags and version tabs. Clicking a part opens a panel built only from doc facts.
  - [x] 5 checkpoints; widgets for v1 lookups, the v2 traffic jam, cursor paging and the cache walkthrough; the calculator; 7 flip cards.
  - [x] A data-model table for each version, from the doc; the rows a version adds are tagged "new".
  - [x] 5 margin-note slots. The deploy build fails while any is empty.
  - [x] Doc-sync tool, `scripts/fidelity.mjs`, and browser checks, `scripts/check-essay.mjs`.
  - [x] The owner revises the doc; Claude syncs the page to it. Done 2026-11-30: most of the text, the diagrams, the panels, the widgets, the estimates and the glossary changed.
  - [ ] The owner writes the 5 margin notes, or keeps some skipped. All 5 are `skip: true` for the early preview (2026-11-30); delete a note's `skip` line when it is written.
  - [ ] Stretch widgets: deferred to the backlog (interview clock, clarifying-questions chat, threshold-order timeline, hot-row heat map, rubric links).
  - Check: `npm test`; `npm run build`; `node check-essay.mjs` (50 checks); `node fidelity.mjs check news-feed` prints "In step with the doc"; screenshots at 1440 and 390 px, light and dark.
- **Phase 3: GitHub notes. DROPPED (2026-12-01).** A one-page summary in the repo would only repeat the essay. The owner shares the repo link, and the README leads readers to the essay.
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
- [ ] **Publish. EARLY PREVIEW LIVE (2026-11-30)** at https://akv1001.github.io/system-design/, from the public repo https://github.com/akv1001/system-design.
  - [x] Create the public repo, push the branch as `main`, turn on Pages (source: GitHub Actions). The first deploy passed, and the 50 browser checks pass on the live site.
  - [ ] Launch: the margin notes are written or deliberately skipped, and the open questions are answered.
  - Check: the deploy workflow passes; the live site and the READMEs render; "Ask" links open the repo's issues. All three held for the preview on 2026-11-30.

## Decisions

| Decision | Why | Rejected, and why |
| --- | --- | --- |
| Pilot formats: interactive essay and 60-second Short. GitHub notes were dropped on 2026-12-01 (see below) | The owner chose them; the essay adds the most over a doc | Social pack, study tools, long video: deferred. Generative video (Sora, Veo): labels garble and diagrams change between frames. NotebookLM: Claude can't run it |
| Doc's teaching voice, word for word, plus the owner's margin notes | The owner chose it; every claim stays the owner's | Rewriting in another voice: the text would stop being the owner's |
| Present, don't solve: no technical claim the doc lacks | The owner's instruction | Filling gaps with Claude's own facts |
| The owner's name and email may be published: the name as the essay's byline and in commits, the email as the commit author and committer. Claude still warns about any other personal detail | The owner approved it on 2026-11-30 | Keeping both out, as CLAUDE.md said until then |
| v1 widget shows the calls and the doc's own times: 10 ms a call, and 1 slow call in 1,000 | The revised doc (2026-11-30) gives these numbers; other slider positions apply the same arithmetic, and the widget says so | Counting lookups only: right while the doc gave no time per call |
| Diagrams route every read of a table through its owner service; the Post Service is drawn tall so both paths reach it | The revised doc: only the owner service reads or writes its table, and "letting a service read a table that another service owns" loses points | The Feed Service reading the Posts and Follows tables directly, as drawn before the revision |
| Data-model tables put the rows a version adds on a pale green wash, with a "new" tag | The doc says "The green row is new"; the tag keeps meaning from resting on color alone | Rewording "green": a new kind of change to the doc's text |
| Estimates use a 100,000-second day | The doc's "Keep the math easy" rule; with it, every rate in the doc is exact | 86,400 seconds with rounding afterwards: the doc no longer rounds that way |
| Checkpoints only where the doc weighs two options; none after version 3's weakness | Checkpoint options must be ones the doc itself weighs, and it names only one fix there | Inventing a second option |
| Each version's data model lives with the diagram data (`newsFeedDataModel` in `newsFeed.ts`), and feeds both the essay's tables and the part panels | One source, so a table and a panel can't disagree after a sync | Typing the tables into the MDX: the panels would repeat them by hand |
| The doc's text is saved in `drafts/` as plain markdown in one fixed form: no bold, no backslash escapes, link text without URLs, tables without the connector's empty header row | The fidelity check compares sentences, and the connector's escapes (`\[`, `\&`, `\*`) break the matches | Saving the connector's output as it comes |
| Part panels show only facts the doc states; gaps stay empty | Same rule; the owner fills gaps by editing the doc | Inferring field types, queue message fields, a Users table |
| One diagram kit: a pure view of (spec, beat, progress) | Site and video share one look; new problems cost little | A separate drawing per medium |
| Clean diagram style | The owner picked it from two styles | Hand-drawn (rough.js): heavy hatching hurt legibility; removed |
| Strong color only for the write path (orange) and read path (blue) | Moving requests stay the strongest marks; the pair passes the colorblind check in both themes | Six strong component colors: they competed with the moving requests |
| Essays as an Astro content collection; the file name is the URL | Frontmatter is schema-checked; the home page lists problems | MDX files under `src/pages`: no schema, no listing |
| Margin notes in `site/src/data/notes/<problem>.yaml`; the CI build fails while any is empty | Keeps the owner's words apart; placeholders can't go live | Notes inside the MDX: mixes authors. A separate check script: could be skipped |
| Doc sync is manual, on request: fetch, diff, update, check | The doc is private in the owner's Drive; only Claude's connector reads it | Automatic sync in CI: no credentials. Publishing the doc: would expose personal lines |
| The doc's text and ID stay out of the repo (`drafts/` is gitignored) | The repo will be public | None |
| Free local voice (Kokoro) for the Short | The owner chose free | ElevenLabs (about $5+/month): possible later |
| Work committed on the branch `news-feed-pilot` | The rule is not to commit to the default branch | Committing to `main`; `main` is created at the first push |
| Publish an early preview now, in the public repo `akv1001/system-design`, pushing the branch as `main` | The owner wants a friend's early feedback and approved a public repo on 2026-11-30. Free Pages needs a public repo, and the link stays the same at launch | An unlisted preview on Netlify or Cloudflare Pages: a second account, and a new link at launch |
| All 5 margin notes `skip: true` for the preview | The deploy build refuses empty notes, and other builds show placeholders meant for the owner. The owner hadn't chosen, and the plan was to share before everything is done | Showing the placeholders: author instructions on a public page. A preview mode that hides empty notes: more code for a short-lived state |
| No GitHub notes page; the README leads readers to the essay, with a "Read the essays" link and a table that links each essay | The owner shares the repo link, and readers should land on the essay from it (2026-12-01). A notes page would only repeat the essay in short | A one-page summary with a still diagram. The full plan: a summary with an animated SVG exported from the kit |
| Pushes use gh's login for that one command (`git -c credential.helper=...`, in CLAUDE.md) | The keychain credential may lack the `workflow` scope that a push touching `.github/workflows/` needs. The owner's git config stays as it was | `gh auth setup-git`: changes git's credentials for every repo on the Mac |

## Current state (2026-11-30)

- **Works:**
  - The home page lists the essay, and `/problems/news-feed/` has every Phase 2 piece above.
  - Light and dark themes, keyboard use, reduced motion, and phone widths (diagrams scroll sideways).
  - Live as an early preview: https://akv1001.github.io/system-design/problems/news-feed/. The home page's "Ask" link opens a new issue on the repo, and the README links to the essay.
- **Unfinished:**
  - The margin notes are not written. All 5 are skipped, so the page shows none.
  - The stretch widgets are not built. Phase 3 was dropped, Phase 4 has not started, and Phase 5 has only its first item, CLAUDE.md.
  - Launch waits on the margin notes and the open questions.
- **Broken:** nothing known.
- **Open findings from the 2026-11-28 audit** (not fixed; the owner decides which to fix):
  - `REQUIRE_NOTES=1 npm run build` empties `site/dist/` of pages. Run in the order CLAUDE.md lists the commands, the preview and the checks then fail; run `npm run build` again first.
  - CLAUDE.md facts:
    - It says Node 22.23, but `site/package.json` needs `>=22.23.4`.
    - The diagrams path `<problem>.ts` is really `newsFeed.ts`.
    - `npx astro preview` backgrounds itself only when Astro detects an agent; a person needs `--background`.
  - CLAUDE.md's "Text never takes a data color": link text and the flip-card hint use `--accent`, the same blue as the read path.
  - CLAUDE.md's list of deliberate changes to the doc's text is out of date:
    - The "Ask: open an issue" change no longer applies; the revised doc dropped that section.
    - Two changes are missing: the title split into a label and a heading, and the dropped table headers ("Question", "Term", "Plain meaning").
  - Decisions the code makes that the table below doesn't record:
    - The check config's `mustNotAppear` list: 6 phrases from the personal lines, and the check fails if one shows up.
    - The deploy runs only on pushes to `main` that touch `site/**` or the workflow, or when started by hand.
    - 9 of the 36 glossary terms are tagged for News Feed only, though CLAUDE.md calls the glossary shared.
  - Resolved by the sync: the tooltip hint that added words to a doc sentence. That section is gone.
- **Build and test status, run 2026-11-30:**
  - `npm test`: 18 of 18 pass (14 estimate tests, 4 paging tests).
  - `npm run build`: passes, 2 pages.
  - `REQUIRE_NOTES=1 npm run build`, with `BASE_PATH=/system-design` as in CI: passes, because all 5 notes are skipped.
  - `node check-essay.mjs`: 50 of 50 pass locally, and on the live site twice in a row. The first live run caught two checks that clicked before their island loaded; they now wait for it.
  - `node fidelity.mjs check news-feed`: "In step with the doc": 553 of 563 sentences and cells word for word, 10 deliberately different.
  - Deploy run 46408115839 passed: build 26 s, deploy 12 s.
- **Git:** branch `news-feed-pilot`, tracking `origin/main` in the public repo https://github.com/akv1001/system-design. `9607661` holds the site and essay, `360da18` CLAUDE.md, this plan and the browser checks, `f339079` the doc sync, and `c3c33cd` the byline and the skipped notes. The two commits after it fix the browser checks and record the publish.
- **Outside the repo (2026-11-30):** `gh` 2.103.3 installed with Homebrew and logged in as `akv1001` (scopes include `workflow`). The GitHub repo was created with Pages on, its source set to GitHub Actions.
- **Files changed for the early preview:** `site/src/data/notes/news-feed.yaml` (all 5 skipped), `scripts/check-essay.mjs` (the notes check, and two checks wait for their island), `README.md` (the essay link), `CLAUDE.md`, `docs/PLAN.md`.
- **Files changed when the notes page was dropped (2026-12-01):** `README.md` (no Notes column or `problems/` folder; a "Read the essays" link), `CLAUDE.md`, `docs/PLAN.md`.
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
- **Files changed by the 2026-11-30 doc sync** (in the 2026-11-30 handoff commit):
  - Added: `components/kit/DataModel.astro`.
  - Changed: `content/problems/news-feed.mdx`, `components/diagrams/newsFeed.ts`, `components/kit/`: `LookupFanout.tsx`, `TrafficJam.tsx`, `PagingDemo.tsx`, `CacheWalkthrough.tsx`, `NewsFeedEstimate.tsx`, `kit.css`; `lib/estimates.ts`, `lib/estimates.test.ts`, `data/glossary.yaml`, `data/notes/news-feed.yaml`, `styles/tokens.css`.
  - Outside `site/src/`: `scripts/check-essay.mjs`, `CLAUDE.md`, `docs/PLAN.md`; and, untracked, `drafts/news-feed.source.md`, `drafts/news-feed.prev.md`, `drafts/news-feed.check.json`.

## Next steps

1. The owner sends a friend the link, https://akv1001.github.io/system-design/problems/news-feed/, and collects feedback, as GitHub issues or messages. Technical changes go into the doc first; then Claude syncs the page.
2. The owner writes the 5 margin notes, in `site/src/data/notes/news-feed.yaml` or in a "Margin notes" section of the doc, deleting each `skip: true` line, or keeps some skipped. A push to `main` redeploys.
3. The owner picks which open audit findings to fix (Current state lists them).
4. Launch: the owner answers the open questions (licenses, series title, Discussions).
5. The next build, the owner's pick: Phase 4, the Short, or Phase 5, the `/present-problem` skill for the next problem.

## Open questions

- Licenses: the repo went public on 2026-11-30 with CC BY 4.0 for text and diagrams and MIT for code. Keep them?
- Keep the series title "System design, version by version" and the home page's intro line, or change them?
- Should the repo's Discussions be on? "Ask" links go to Issues now. (The repo's name, `system-design`, was chosen on 2026-11-30.)
- Margin notes: write all 5, skip some, or drop the feature? All 5 are skipped for the preview.
- The feature backlog table also lives in a claude.ai doc, linked from Claude's project memory. Keep both, or move the backlog here?
- Which stretch widgets, if any, should be built?
- The revised doc gives each store's key, value and example, so the panels show them. It still doesn't say what a "new post" message carries, the field types, or where users are stored. Add these to the doc?
- The home page's "How to read these" list (guess first, read and compare, ask) came from the doc's "How to use this doc" section, which the revised doc dropped. Keep it as site copy, or remove it?
