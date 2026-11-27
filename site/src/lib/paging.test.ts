import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageAfter, pageByNumber, repeats } from './paging.ts';

// Twenty posts, newest first; then two new posts arrive at the top while the user scrolls.
const before = Array.from({ length: 20 }, (_, i) => 20 - i);
const after = [22, 21, ...before];
const SIZE = 4;

test('the first page is the same either way', () => {
  assert.deepEqual(pageByNumber(before, 1, SIZE), [20, 19, 18, 17]);
  assert.deepEqual(pageAfter(before, null, SIZE), [20, 19, 18, 17]);
});

test('page numbers shift: page 2 repeats posts from page 1', () => {
  const page1 = pageByNumber(before, 1, SIZE);
  const page2 = pageByNumber(after, 2, SIZE);
  assert.deepEqual(page2, [18, 17, 16, 15]);
  assert.deepEqual(repeats(page1, page2), [18, 17]);
});

test('a cursor marks a fixed point: new posts cannot shift it', () => {
  const page1 = pageAfter(before, null, SIZE);
  const page2 = pageAfter(after, page1.at(-1)!, SIZE);
  assert.deepEqual(page2, [16, 15, 14, 13]);
  assert.deepEqual(repeats(page1, page2), []);
});

test('a cursor past the end of the list returns nothing', () => {
  assert.deepEqual(pageAfter(before, 1, SIZE), []);
});
