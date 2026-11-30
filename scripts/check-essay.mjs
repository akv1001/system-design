// Browser checks for the News Feed essay: diagrams, clickable parts, widgets, keyboard use, reduced motion.
// Needs the built site served locally (in site/: npm run build, then npx astro preview).
//
//   node check-essay.mjs [--base http://localhost:4321] [--out ./shots]
//
// Prints PASS/FAIL lines and exits 1 on any failure. Uses the installed Google Chrome; set CHROME_PATH to use another.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    base: { type: 'string', default: 'http://localhost:4321' },
    out: { type: 'string', default: './shots' },
  },
});
const URL = `${values.base}/problems/news-feed/`;
const OUT = values.out;
await mkdir(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ executablePath: CHROME });
const results = [];
const check = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
const errors = [];

async function open(reducedMotion = 'no-preference') {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL, { waitUntil: 'networkidle' });
  return page;
}

const text = (loc) => loc.evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
// Chip labels without their small tags ("again", "new"), joined by spaces.
const chips = (loc) => loc.locator('.kit-chip').evaluateAll((els) => els.map((el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()).join(' '));
// Wait until the island holding this element has hydrated (Astro drops the ssr attribute).
const hydrated = (page, inner) => page.waitForSelector(`astro-island:not([ssr]) ${inner}`, { timeout: 10000 });
// Scroll a widget into view, then wait until its own island has hydrated, so clicks reach React.
const ready = async (loc) => {
  await loc.scrollIntoViewIfNeeded();
  await loc.locator('xpath=ancestor::astro-island[1]').evaluate(
    (island) =>
      new Promise((done) => {
        if (!island.hasAttribute('ssr')) return done(true);
        const watch = new MutationObserver(() => {
          if (!island.hasAttribute('ssr')) {
            watch.disconnect();
            done(true);
          }
        });
        watch.observe(island, { attributes: true });
      }),
  );
};

{
  const page = await open();

  // Byline: the owner's name, which the owner approved for publishing
  check('byline names the author', (await text(page.locator('.essay-head .byline'))) === 'By Aayush Vyas');

  // Glossary tooltip
  const term = page.locator('.term').first();
  await term.scrollIntoViewIfNeeded();
  await term.hover();
  await page.waitForTimeout(250);
  check('tooltip shows on hover', (await term.locator('.term-tip').evaluate((el) => getComputedStyle(el).visibility)) === 'visible');

  // Version 1 diagram: autoplay, step, legend toggle
  const v1 = page.locator('.dg-figure').first();
  await v1.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  check('v1 diagram autoplays', (await v1.locator('.dg-packet').count()) > 0);
  await v1.getByRole('button', { name: 'Next step' }).click();
  await page.waitForTimeout(2600);
  check('stepping pauses at the end of a beat', (await text(v1.locator('.dg-play'))).includes('Play'));
  await v1.getByRole('button', { name: 'Read path' }).click();
  const hidden = await v1.locator('.dg-edge--read.is-hidden').count();
  check('turning off the read path hides its edges', hidden === 6, `${hidden} hidden`);
  await v1.getByRole('button', { name: 'Read path' }).click();
  check('v1 shows 6 beats', (await text(v1.locator('.kit-stepper-count'))).includes('of 6'));

  // Lookups slider (keyboard)
  const fan = page.locator('.kit-fanout');
  await fan.scrollIntoViewIfNeeded();
  await hydrated(page, '.kit-fanout');
  const slider = fan.locator('input[type=range]');
  await slider.focus();
  await page.keyboard.press('Home');
  check('Home sets 10 accounts', (await fan.locator('rect.is-on').count()) === 10 && (await text(fan.locator('.kit-hero-value').first())) === '10');
  await page.keyboard.press('ArrowRight');
  const afterOne = await fan.locator('rect.is-on').count();
  check('ArrowRight adds lookups', afterOne > 10, `${afterOne}`);
  await page.keyboard.press('End');
  check('End sets 2,000 accounts', (await fan.locator('rect.is-on').count()) === 2000);
  const heroes = await fan.locator('.kit-hero-value').allTextContents();
  check('2,000 calls one after another take 20 s', heroes[1] === '20 s', heroes[1]);
  check('2,000 calls in parallel meet about 2 slow ones', heroes[2] === 'about 2', heroes[2]);
  check('20 s is 40 times the 500 ms target', (await text(fan.locator('.kit-page-result'))).includes('40 times the 500 ms target'));

  // Data model tables: the rows each version adds are tagged in words, not by color alone
  const newRows = await page.locator('.data-model tr.is-new').count();
  check('data model tables mark 6 new rows (1, 3 and 2)', newRows === 6, `${newRows}`);
  check('every new row says "new"', (await page.locator('.data-model tr.is-new .row-new').count()) === newRows);

  // Version 1 checkpoint
  const cp = page.locator('.kit-checkpoint').filter({ hasText: 'Keep building it' });
  await ready(cp);
  await cp.getByRole('button', { name: /Keep building it/ }).click();
  let r = await text(cp.locator('.kit-checkpoint-result'));
  check('wrong pick explains version 1', r.includes('Not quite') && r.includes('heaviest load'));
  check('reveal shows the 20 to 1 reason', r.includes('20 to 1'));
  await cp.getByRole('button', { name: /Build each feed in advance/ }).click();
  check('right pick confirms', (await text(cp.locator('.kit-checkpoint-result'))).startsWith('Yes.'));

  // Push-to-pull checkpoint has no separate reveal; the paragraphs after it explain.
  const order = page.locator('.kit-checkpoint').filter({ hasText: 'When should feed workers stop pushing' });
  await ready(order);
  await order.getByRole('button', { name: 'Skip and show the answer' }).click();
  r = await text(order.locator('.kit-checkpoint-result'));
  check('skip shows the answer', r.includes('At 10:10, when the job has finished'));
  check('no reveal box when none is given', !r.includes('Why:'));

  // Traffic jam: plays to the end
  const jam = page.locator('.kit-jam');
  await jam.scrollIntoViewIfNeeded();
  await page.waitForTimeout(4000);
  const mid = await text(jam.locator('.kit-jam-readout'));
  await page.waitForTimeout(8000);
  const end = await text(jam.locator('.kit-jam-readout'));
  check('traffic jam counts time', /^\d+ s/.test(mid) && mid !== end, `mid "${mid.slice(0, 12)}"`);
  check('traffic jam ends at 100 s and 100 million copies', end.startsWith('100 s') && end.includes('100 million of 100 million'));
  check('end state says about 100 seconds', (await text(jam.locator('.kit-jam-status'))).includes('about 100 seconds'));
  check('red overrun past the target', (await jam.locator('.kit-jam-over').count()) === 1);

  // Paging demo
  const pg = page.locator('.kit-paging');
  await ready(pg);
  await pg.getByRole('button', { name: 'Next step' }).click();
  check('step 2 shows two new posts', (await pg.locator('.kit-page-server .kit-chip.is-new').count()) === 2);
  await pg.getByRole('button', { name: 'Next step' }).click();
  const cols = pg.locator('.kit-page-col');
  check('page numbers repeat 2 posts', (await cols.nth(0).locator('.kit-chip.is-repeat').count()) === 2);
  check('page 2 by number is p18–p15', (await chips(cols.nth(0).locator('.kit-page-row').nth(1))) === 'p18 p17 p16 p15');
  check('cursor repeats none and continues at p16', (await cols.nth(1).locator('.kit-chip.is-repeat').count()) === 0 && (await chips(cols.nth(1).locator('.kit-page-row').nth(1))) === 'p16 p15 p14 p13');
  await page.screenshot({ path: `${OUT}/paging-step3.png`, clip: await pg.boundingBox() });
  await pg.getByRole('button', { name: 'Start over' }).click();
  check('start over returns to step 1', (await text(pg.locator('.kit-stepper-count'))) === 'Step 1 of 3');

  // Cache walkthrough
  const cw = page.locator('.kit-cache');
  await ready(cw);
  const active = async () => (await cw.locator('.kit-cache-row.is-active .kit-cache-key').allTextContents()).join(' | ');
  check('step 1 reads feed:alice and popular:alice', (await active()) === 'feed:alice | popular:alice');
  await cw.getByRole('button', { name: 'Next step' }).click();
  check('step 2 reads both recent lists', (await active()) === 'recent:star1 | recent:star2');
  await cw.getByRole('button', { name: 'Next step' }).click();
  check('step 3 merges, newest first', (await chips(cw.locator('.kit-cache-merge'))) === 'p903 p881 p877 p870 p866 …');
  await cw.getByRole('button', { name: 'Next step' }).click();
  check('step 4 reads the posts', (await active()).startsWith('post:p903'));
  await page.screenshot({ path: `${OUT}/cache-step4.png`, clip: await cw.boundingBox() });

  // Clickable parts in the Deep dive 2 (version 3) diagram
  {
    const v3 = page.locator('.dg-figure').nth(2);
    await v3.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const feedCache = v3.locator('[data-node="feedCache"]');
    await feedCache.click();
    await page.waitForTimeout(500);
    let panel = await text(v3.locator('.dg-panel'));
    check('clicking the feed cache shows its three keys', panel.includes('feed:{userId}') && panel.includes('popular:{userId}') && panel.includes('mode:star1 → pull'));
    check('opening a part pauses the animation', (await text(v3.locator('.dg-play'))).includes('Play'));
    check('the part says it is expanded', (await feedCache.getAttribute('aria-expanded')) === 'true');
    await v3.screenshot({ path: `${OUT}/panel-feed-cache.png` });
    await v3.locator('[data-node="follows"]').click();
    await page.waitForTimeout(400);
    panel = await text(v3.locator('.dg-panel'));
    check('clicking the Follows table shows its fields', panel.includes('followerId') && panel.includes('followeeId') && panel.includes('reverse index'));
    await v3.locator('.dg-panel').screenshot({ path: `${OUT}/panel-follows.png` });
    await page.keyboard.press('Escape');
    check('Escape closes the panel', (await v3.locator('.dg-panel').count()) === 0);
    check('focus returns to the part', (await page.evaluate(() => document.activeElement?.getAttribute('data-node'))) === 'follows');
    await page.keyboard.press('Enter');
    check('Enter on a focused part opens it', (await v3.locator('.dg-panel').count()) === 1);
    await v3.locator('[data-node="follows"]').click();
    check('clicking the open part closes it', (await v3.locator('.dg-panel').count()) === 0);
    const parts = await v3.locator('.dg-part.is-selectable').count();
    check('every part of version 3 is selectable', parts === 12, `${parts}`);
  }

  // Version tabs
  const ev = page.locator('.dg-versions');
  await ev.scrollIntoViewIfNeeded();
  await ev.getByRole('tab', { name: /Version 3/ }).click();
  check('tab 3 shows the follower counts table', (await text(ev.locator('svg.dg'))).includes('counts table'));
  await page.keyboard.press('ArrowRight');
  const selected = await text(ev.locator('[role=tab][aria-selected=true]'));
  check('arrow key moves to version 4', selected.startsWith('Version 4') && (await text(ev.locator('svg.dg'))).includes('Post cache'));
  check('version 4 tags the post cache as new', (await ev.locator('.dg-new').count()) === 1);
  await ev.locator('[data-node="postCache"]').click();
  const v4panel = await text(ev.locator('.dg-panel'));
  check('version 4 post cache holds posts and recent lists', v4panel.includes('post:{postId}') && v4panel.includes('recent:{accountId}') && v4panel.includes('hot key'));

  // Flip card
  const flip = page.locator('.kit-flip-inner').first();
  await flip.scrollIntoViewIfNeeded();
  await flip.click();
  check('flip card turns over', (await flip.getAttribute('aria-expanded')) === 'true');

  // Margin notes: all five are skipped for the early preview (2026-11-30), so none shows, not even a
  // placeholder. When the owner writes a note and removes its `skip`, update this check.
  check('no margin notes or placeholders while all five are skipped', (await page.locator('.margin-note').count()) === 0);
  await page.close();
}

// Reduced motion: nothing moves on its own; the traffic jam shows its end state.
{
  const page = await open('reduce');
  const v2 = page.locator('.dg-figure').nth(1);
  await v2.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  check('reduced motion: diagram does not autoplay', (await v2.locator('.dg-packet').count()) === 0);
  const jam = page.locator('.kit-jam');
  await jam.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  check('reduced motion: traffic jam shows the end state', (await text(jam.locator('.kit-jam-readout'))).startsWith('100 s'));
  await page.close();
}

check('no console errors', errors.length === 0, errors.join(' / '));
console.log(results.join('\n'));
console.log(`\n${results.filter((l) => l.startsWith('PASS')).length}/${results.length} passed`);
await browser.close();
process.exit(results.some((l) => l.startsWith('FAIL')) ? 1 : 0);
