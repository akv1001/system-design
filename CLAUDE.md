# System design, version by version

The owner's system design interview solutions (Google Docs), presented as interactive essays and short videos. Claude presents them and never solves the problems.

Stack: Astro 7 + MDX + React 19 islands in `site/`, a static build deployed to GitHub Pages by GitHub Actions. The site needs Node 22.23 or later; CI uses Node 24. Unit tests use Node's built-in test runner. Browser checks use playwright-core with the installed Google Chrome.

Live: https://akv1001.github.io/system-design/, built from the public repo https://github.com/akv1001/system-design.

@docs/PLAN.md

## Commands

```sh
# Site: run in site/
npm install
npm run dev                         # http://localhost:4321
npm test                            # unit tests: src/**/*.test.ts
npm run build                       # static site in site/dist/
REQUIRE_NOTES=1 npm run build       # what CI runs: fails while a margin note is empty
npx astro preview                   # serves dist/ in the background at http://localhost:4321
npx astro preview stop

# Checks: run in scripts/ after `npm install` there. The first two need the preview server.
node check-essay.mjs                # 50 browser checks of the News Feed essay
node screenshot.mjs / /problems/news-feed/    # full-page screenshots, 1440 and 390 px, light and dark
node fidelity.mjs check news-feed   # every doc sentence is on the built page (needs drafts/)
node fidelity.mjs diff <old.md> <new.md>      # what changed in a doc, and where it is used
node check-essay.mjs --base https://akv1001.github.io/system-design   # the same checks on the live site

# Publish: run in the repo root, and only when the owner asks. Pushing to main deploys the site when
# site/** or the workflow changed. The -c flags make this push use gh's login, which has the workflow scope.
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin news-feed-pilot:main
gh run watch $(gh run list --limit 1 --json databaseId -q '.[0].databaseId') --exit-status
```

## Folders

- `site/src/content/problems/<problem>.mdx`: one essay per problem. The file name is the URL: `/problems/<problem>/`.
- `site/src/components/kit/`: the shared diagram kit and widgets.
- `site/src/components/diagrams/<problem>.ts`: the diagrams as data. A problem's versions share one layout. Captions and part panels quote the doc.
- `site/src/data/glossary.yaml`: the shared glossary, word for word from the docs.
- `site/src/data/notes/<problem>.yaml`: the owner's margin notes, in the owner's words only.
- `site/src/lib/`: the formulas and logic behind the widgets, with tests beside them.
- `scripts/`: screenshots, browser checks, and the fidelity check.
- `drafts/`: local only and gitignored. Holds each doc's text (`<problem>.source.md`) and the fidelity check's list of deliberate differences (`<problem>.check.json`).
- `docs/PLAN.md`: plan, decisions, state and next steps.

## Conventions

- Present, don't solve. Every number and claim traces to the owner's doc, and anything illustrative is labeled. Panels leave the doc's gaps empty.
- Essay text is the doc word for word, with these deliberate changes:
  - personal lines are removed, except the owner's name, which the page shows as a byline;
  - "doc" becomes "page";
  - "Bring questions to the chat" becomes "Ask: open an issue".
- Diagram captions and checkpoint outcomes use the doc's own sentences.
- Clean diagram style only. Strong color marks only the write path (orange) and read path (blue). Components get pale fills and distinct shapes.
- Text never takes a data color, and status colors always come with an icon and words.
- Every widget works by keyboard, respects reduced motion, and has a text alternative.
- The repo is public (since 2026-11-30): never commit the doc's ID, personal details, or anything from `drafts/`. The owner approved two exceptions on 2026-11-30: their name, Aayush Vyas, on the site and in commits, and their personal email address as the commit author and committer. Warn the owner about any other personal detail that could be published.
- Work happens on the branch `news-feed-pilot`; don't commit to `main`. Commit when asked, or at a handoff (Working rules).
- The branch tracks `origin/main`, and pushing it there publishes the site. Push only when the owner asks.
- The owner shares the repo link, so the README must lead readers to the essays: each problem gets a row in its table that links the essay.

## Syncing a revised doc

1. Fetch the doc with the Google Drive connector; its ID is in Claude's project memory, not in this repo.
2. Rename the old `drafts/<problem>.source.md` to `drafts/<problem>.prev.md`, replacing any older `.prev.md`. Save the new text as `drafts/<problem>.source.md` in the old copy's plain form: no bold, no backslash escapes, link text without URLs, and tables without the empty header row and the `:-:` row.
   - If a section is missing from the new text, ask the owner before removing it from the page. In the 2026-11-30 revision, the API table had been deleted by mistake.
3. Run `node scripts/fidelity.mjs diff drafts/<problem>.prev.md drafts/<problem>.source.md`.
4. Update every place it lists: the essay, captions, panels, widgets, and `site/src/lib` estimates and tests.
5. Build. Then `node scripts/fidelity.mjs check <problem>` must print "In step with the doc".

## Gotchas

- `astro preview` runs in the background and listens on IPv6 only. Use `http://localhost:4321`, not `127.0.0.1`.
- zsh reads `[slug]` as a glob: quote paths such as `'site/src/pages/problems/[slug].astro'`.
- MDX treats `{...}` as code. Put `{id}` and similar in inline code.
- Frontmatter strings get no smart quotes; type curly quotes there by hand.
- Islands hydrate when visible (`client:visible`). Browser checks must wait for `astro-island:not([ssr])` before pressing keys or clicking: use `ready()` in `check-essay.mjs`. Locally the JavaScript arrives at once, so a bare scroll-then-click passes there and fails on the live site.
- Git on this Mac stores GitHub credentials in the keychain (`osxkeychain`), and that credential may lack the `workflow` scope. Push with gh's login, as in Commands.
- Glossary tooltips put each definition inside its sentence's HTML. Strip `span.term-tip` before comparing page text with the doc.
- React renders `p{id}` as two text nodes. Join all of a chip's text nodes to read it.
- An SVG with `role="img"` hides its children from screen readers. Clickable diagrams use `role="group"` with a button per part.
- The doc keeps the math easy by rounding a day to 100,000 seconds, so its rates are exact: 100 s is 100 million ÷ 1 million. `site/src/lib/estimates.ts` uses the same day, and its tests expect the doc's numbers.

## Environment variables

- `SITE_URL`: the site's origin. CI sets it.
- `BASE_PATH`: the project site's base path, `/<repo>`. CI sets it.
- `PUBLIC_REPO_URL`: the repo URL for "Ask" links. CI sets it; without it, local builds show plain text.
- `REQUIRE_NOTES`: when `1`, the build fails while a margin note is empty. CI sets it.
- `CHROME_PATH`: optional. Points the `scripts/` tools at another Chrome.

## Working rules

When a phase ends, or when I type 'handoff': update docs/PLAN.md, record new decisions with reasons, commit, and tell me it is safe to /clear.

## Compact instructions

Keep the current task, the files changed, failing tests, and decisions not yet in docs/PLAN.md.
