# System design, version by version

Interview-style system design problems, worked step by step. Each design starts with the simplest thing that meets the requirements, and each new version fixes one named weakness of the one before.

I'm preparing for senior system design interviews and publishing each problem as I work through it. Every problem comes in two forms:

- **Interactive essay.** Diagrams you can play, pause and step through; estimates you can change; checkpoints that ask you to guess the fix before you see it.
- **Notes.** The same design on one page, readable right here on GitHub.

## Problems

| # | Problem | What it covers | Essay | Notes |
|---|---|---|---|---|
| 01 | Design a News Feed | Building the feed when you read or when you write, the account with 100 million followers, paging that never repeats a post | [Read it](https://akv1001.github.io/system-design/problems/news-feed/) (in progress) | In progress |

## How to read these

1. **Guess first.** Before you read a step, spend one minute on what you would say. A wrong guess is fine.
2. **Read and compare.** Note where your guess was different. Every technical term has a definition when you hover over it or tap it.
3. **Ask.** Every "why this and not that?" is worth asking. Open an issue.

## How this repo is built

- `site/`: the interactive essays (Astro, MDX and React), deployed to GitHub Pages.
- `problems/`: one folder of notes per problem.
- `scripts/`: screenshot and export helpers, and `fidelity.mjs`, which keeps each essay in step with its source doc.

## License

Text and diagrams: [CC BY 4.0](LICENSE-CONTENT.md). Code: [MIT](LICENSE).
