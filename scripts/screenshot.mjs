// Full-page screenshots of the built site, for review.
//
//   node screenshot.mjs --out ./shots / /problems/news-feed/
//
// Each page is captured at each width and theme. Console errors fail the run.
// It also prints what each animated diagram is doing, so a stuck one shows up.
// Uses the installed Google Chrome; set CHROME_PATH to use another.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    base: { type: 'string', default: 'http://localhost:4321' },
    out: { type: 'string', default: './shots' },
    wait: { type: 'string', default: '2500' },
    widths: { type: 'string', default: '1440,390' },
    themes: { type: 'string', default: 'light,dark' },
    motion: { type: 'string', default: 'no-preference' },
  },
});

const browser = await chromium.launch({ executablePath: CHROME });
await mkdir(values.out, { recursive: true });
let problems = 0;

for (const path of positionals) {
  for (const width of values.widths.split(',').map(Number)) {
    for (const theme of values.themes.split(',')) {
      const tag = `${path} ${width}px ${theme}`;
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        colorScheme: theme,
        reducedMotion: values.motion,
      });
      page.on('console', (m) => {
        if (m.type() === 'error') {
          problems++;
          console.log(`  console error [${tag}]: ${m.text()}`);
        }
      });
      page.on('pageerror', (e) => {
        problems++;
        console.log(`  page error [${tag}]: ${e.message}`);
      });

      await page.goto(values.base + path, { waitUntil: 'networkidle' });
      // Scroll through once so every island that hydrates on sight does so.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 150));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(Number(values.wait));

      const diagrams = await page.$$eval('.dg-figure', (figures) =>
        figures.map((f) => ({
          packets: f.querySelectorAll('.dg-packet').length,
          caption: (f.querySelector('.dg-caption')?.textContent ?? '').slice(0, 70),
        })),
      );
      diagrams.forEach((d, i) => console.log(`  [${tag}] diagram ${i + 1}: ${d.packets} packet(s) · ${d.caption}`));

      const name = `${path.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home'}-${width}-${theme}.png`;
      await page.screenshot({ path: `${values.out}/${name}`, fullPage: true });
      console.log(`saved ${name}`);
      await page.close();
    }
  }
}

await browser.close();
if (problems) {
  console.log(`${problems} console problem(s)`);
  process.exitCode = 1;
}
