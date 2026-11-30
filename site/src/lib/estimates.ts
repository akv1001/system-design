/**
 * Back-of-the-envelope estimates for "Design a News Feed".
 * Every formula and default here comes from the worked example's own numbers;
 * nothing is added. The doc keeps the math easy by rounding a day to 100,000 seconds
 * (a day has 86,400), so its rates come out exact: "about 5,000 a second" is 5,000 here.
 */

/** "For example, a day has 86,400 seconds; use 100,000." */
export const SECONDS_PER_DAY = 100_000;

export interface FeedInputs {
  /** Daily active users. Doc: 1 billion. */
  dailyUsers: number;
  /** Posts per daily user per day. Doc: 0.5. */
  postsPerUserPerDay: number;
  /** Feed loads per daily user per day. Doc: 10. */
  loadsPerUserPerDay: number;
  /** Average followers per account. Doc: 200. */
  avgFollowers: number;
  /** Post IDs kept in each feed list. Doc: 500. */
  listLength: number;
  /** Bytes per post ID. Doc: 8. */
  idBytes: number;
  /** Memory per cache server, in GB. Doc: 100. */
  serverMemoryGB: number;
}

export const DOC_DEFAULTS: FeedInputs = {
  dailyUsers: 1e9,
  postsPerUserPerDay: 0.5,
  loadsPerUserPerDay: 10,
  avgFollowers: 200,
  listLength: 500,
  idBytes: 8,
  serverMemoryGB: 100,
};

export interface FeedEstimate {
  postsPerDay: number;
  postsPerSecond: number;
  loadsPerDay: number;
  loadsPerSecond: number;
  copiesPerDay: number;
  copiesPerSecond: number;
  /** One feed list per daily user × IDs per list × bytes per ID, before replication. */
  cacheBytes: number;
  cacheServers: number;
  /** Feed loads per new post. Doc: 20 to 1. */
  loadsPerPost: number;
}

/** Deep dive 1's estimate table. */
export function estimateFeed(i: FeedInputs): FeedEstimate {
  const postsPerDay = i.dailyUsers * i.postsPerUserPerDay;
  const loadsPerDay = i.dailyUsers * i.loadsPerUserPerDay;
  const copiesPerDay = postsPerDay * i.avgFollowers;
  const cacheBytes = i.dailyUsers * i.listLength * i.idBytes;
  return {
    postsPerDay,
    postsPerSecond: postsPerDay / SECONDS_PER_DAY,
    loadsPerDay,
    loadsPerSecond: loadsPerDay / SECONDS_PER_DAY,
    copiesPerDay,
    copiesPerSecond: copiesPerDay / SECONDS_PER_DAY,
    cacheBytes,
    cacheServers: cacheBytes / (i.serverMemoryGB * 1e9),
    loadsPerPost: loadsPerDay / postsPerDay,
  };
}

/** Version 1's weakness, one after another: "2,000 × 10 ms = 20 seconds". */
export function sequentialMs(calls: number, msPerCall: number): number {
  return calls * msPerCall;
}

/** Version 1's weakness, in parallel: "1 call in 1,000" slow, so 2,000 calls meet "about 2 such calls". */
export function slowCalls(calls: number, oneIn: number): number {
  return calls / oneIn;
}

/** Version 2's weakness: one post from a popular account equals this many ordinary posts. */
export function ordinaryPostsEquivalent(followers: number, avgFollowers: number): number {
  return followers / avgFollowers;
}

/** Seconds of the whole system's copy capacity that one post uses. */
export function copySeconds(followers: number, copiesPerSecond: number): number {
  return followers / copiesPerSecond;
}

/** Version 3's popular list: daily users × popular accounts each × bytes per ID. Doc: about 10 IDs. */
export function popularListBytes(dailyUsers: number, popularPerUser: number, idBytes: number): number {
  return dailyUsers * popularPerUser * idBytes;
}

/** Version 3's weakness: post bodies read from the Posts table each second. Doc: 20 per page. */
export function postReadsPerSecond(loadsPerSecond: number, postsPerPage: number): number {
  return loadsPerSecond * postsPerPage;
}

/** Version 3's weakness: index reads each second, one for each popular account a user follows. Doc: about 10. */
export function indexReadsPerSecond(loadsPerSecond: number, popularPerUser: number): number {
  return loadsPerSecond * popularPerUser;
}

/** Version 3's weakness: reads of one popular post, when a share of its followers opens the feed within some seconds. */
export function hotPostReadsPerSecond(followers: number, shareOpening: number, seconds: number): number {
  return (followers * shareOpening) / seconds;
}

/** Version 4's post cache: new posts per day × bytes per post × days kept, before replication. */
export function postCacheBytes(postsPerDay: number, postBytes: number, days: number): number {
  return postsPerDay * postBytes * days;
}

/** "Lists hold IDs, not posts": feed-list memory if each entry held a full post (about 1 KB). */
export function fullPostListBytes(dailyUsers: number, listLength: number, postBytes: number): number {
  return dailyUsers * listLength * postBytes;
}
