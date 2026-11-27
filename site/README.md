# Site

The interactive essays, built with Astro, MDX and React.

```sh
npm install
npm run dev      # local server at http://localhost:4321
npm test         # checks the estimate formulas and the paging logic against the write-ups
npm run build    # static site in dist/
```

- `src/content/problems/`: one essay per problem, in MDX. The file name is the URL: `news-feed.mdx` → `/problems/news-feed/`.
- `src/data/notes/`: the author's margin notes, one YAML file per problem. While a note is empty, local builds show a placeholder and the deploy build (`REQUIRE_NOTES=1`) fails.
- `src/data/glossary.yaml`: the shared glossary, word for word from each write-up.
- `src/components/kit/`: the shared diagram kit and widgets (flow diagram, version tabs, checkpoint, calculator, flip card, glossary term, margin note).
- `src/components/diagrams/`: one file per problem's diagrams, as plain data. All versions of a design share one layout.
- `src/lib/`: the formulas and logic behind the widgets, with tests next to them.
