// Checks that the calculator's defaults reproduce every number in the worked example.
// The doc says "about" for rates, so those are checked to the doc's own rounding.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DOC_DEFAULTS,
  estimateFeed,
  ordinaryPostsEquivalent,
  copySeconds,
  popularListBytes,
  postReadsPerSecond,
  fullPostListBytes,
  roundSig,
} from './estimates.ts';

const e = estimateFeed(DOC_DEFAULTS);
const within = (actual: number, expected: number, tolerance: number) =>
  Math.abs(actual - expected) / expected <= tolerance;

test('new posts: 500 million a day, about 6,000 a second', () => {
  assert.equal(e.postsPerDay, 500e6);
  assert.equal(roundSig(e.postsPerSecond, 1), 6_000);
});

test('feed loads: 10 billion a day, about 115,000 a second', () => {
  assert.equal(e.loadsPerDay, 10e9);
  assert.ok(within(e.loadsPerSecond, 115_000, 0.01), `${e.loadsPerSecond}`);
});

test('copies written: 100 billion a day, about 1.2 million a second', () => {
  assert.equal(e.copiesPerDay, 100e9);
  assert.equal(roundSig(e.copiesPerSecond, 2), 1.2e6);
});

test('cache memory: 4 TB, about 40 servers with 100 GB each', () => {
  assert.equal(e.cacheBytes, 4e12);
  assert.equal(e.cacheServers, 40);
});

test('feed loads outnumber new posts 20 to 1', () => {
  assert.equal(e.loadsPerPost, 20);
});

test('a 100-million-follower post is the copy work of 500,000 ordinary posts, about 83 seconds', () => {
  assert.equal(ordinaryPostsEquivalent(100e6, DOC_DEFAULTS.avgFollowers), 500_000);
  // The doc divides by the rounded rate ("at the average rate of 1.2 million copies a second").
  assert.equal(Math.round(copySeconds(100e6, roundSig(e.copiesPerSecond, 2))), 83);
});

test('popular lists: about 80 GB', () => {
  assert.equal(popularListBytes(DOC_DEFAULTS.dailyUsers, 10, DOC_DEFAULTS.idBytes), 80e9);
});

test('version 3 reads 2.3 million posts a second from the database', () => {
  assert.equal(roundSig(postReadsPerSecond(e.loadsPerSecond, 20), 2), 2.3e6);
});

test('lists of full posts would need about 500 TB instead of 4 TB', () => {
  assert.equal(fullPostListBytes(DOC_DEFAULTS.dailyUsers, DOC_DEFAULTS.listLength, 1_000), 500e12);
});
