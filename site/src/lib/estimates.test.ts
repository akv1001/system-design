// Checks that the formulas and the calculator's defaults reproduce every number in the worked example.
// The doc rounds a day to 100,000 seconds, so its rates are exact; "about 17,000" is its one rounded result.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DOC_DEFAULTS,
  SECONDS_PER_DAY,
  estimateFeed,
  sequentialMs,
  slowCalls,
  ordinaryPostsEquivalent,
  copySeconds,
  popularListBytes,
  postReadsPerSecond,
  indexReadsPerSecond,
  hotPostReadsPerSecond,
  postCacheBytes,
  fullPostListBytes,
} from './estimates.ts';

const e = estimateFeed(DOC_DEFAULTS);

test('a day is rounded to 100,000 seconds', () => {
  assert.equal(SECONDS_PER_DAY, 100_000);
});

test('version 1, one after another: 2,000 × 10 ms = 20 seconds, 40 times the 500 ms target; 2 seconds at 1 ms', () => {
  assert.equal(sequentialMs(2_000, 10), 20_000);
  assert.equal(sequentialMs(2_000, 10) / 500, 40);
  assert.equal(sequentialMs(2_000, 1), 2_000);
});

test('version 1, in parallel: 2,000 calls at 1 slow call in 1,000 meet about 2', () => {
  assert.equal(slowCalls(2_000, 1_000), 2);
});

test('new posts: 500 million a day, about 5,000 a second', () => {
  assert.equal(e.postsPerDay, 500e6);
  assert.equal(e.postsPerSecond, 5_000);
});

test('feed loads: 10 billion a day, about 100,000 a second', () => {
  assert.equal(e.loadsPerDay, 10e9);
  assert.equal(e.loadsPerSecond, 100_000);
});

test('copies written: 100 billion a day, about 1 million a second', () => {
  assert.equal(e.copiesPerDay, 100e9);
  assert.equal(e.copiesPerSecond, 1e6);
});

test('cache memory: 4 TB, about 40 servers with 100 GB each', () => {
  assert.equal(e.cacheBytes, 4e12);
  assert.equal(e.cacheServers, 40);
});

test('feed loads outnumber new posts 20 to 1', () => {
  assert.equal(e.loadsPerPost, 20);
});

test('a 100-million-follower post is the copy work of 500,000 ordinary posts, about 100 seconds', () => {
  assert.equal(ordinaryPostsEquivalent(100e6, DOC_DEFAULTS.avgFollowers), 500_000);
  assert.equal(copySeconds(100e6, e.copiesPerSecond), 100);
});

test('popular lists: about 80 GB', () => {
  assert.equal(popularListBytes(DOC_DEFAULTS.dailyUsers, 10, DOC_DEFAULTS.idBytes), 80e9);
});

test('version 3 reads 2 million posts and 1 million index rows a second', () => {
  assert.equal(postReadsPerSecond(e.loadsPerSecond, 20), 2e6);
  assert.equal(indexReadsPerSecond(e.loadsPerSecond, 10), 1e6);
});

test('a popular post: 1 in 10 of 100 million followers in 10 minutes is about 17,000 reads a second', () => {
  const perSecond = hotPostReadsPerSecond(100e6, 0.1, 600);
  assert.equal(100e6 * 0.1, 10e6);
  assert.equal(Math.round(perSecond / 1_000) * 1_000, 17_000);
});

test('post cache: one day of posts is 500 GB; three days fit on about 15 servers with 100 GB each', () => {
  assert.equal(postCacheBytes(e.postsPerDay, 1_000, 1), 500e9);
  assert.equal(postCacheBytes(e.postsPerDay, 1_000, 3) / (DOC_DEFAULTS.serverMemoryGB * 1e9), 15);
});

test('lists of full posts would need about 500 TB instead of 4 TB', () => {
  assert.equal(fullPostListBytes(DOC_DEFAULTS.dailyUsers, DOC_DEFAULTS.listLength, 1_000), 500e12);
});
