import type { Beat, DiagramSpec, EdgeSpec, FlowScript, NodeDetails, NodeSpec, Point } from '../kit/model';
import { anchor } from '../kit/model';

/**
 * News Feed, versions 1 to 4. Every version uses the same layout, so a part keeps its
 * place as the design grows: write path on top, read path below, stores in the middle.
 * Each table has one owner service, and only that service reads or writes it, so the
 * Feed Service reaches posts through the Post Service and follows through the Follow Service.
 * Captions are the worked example's own sentences, lightly joined.
 */

const N = {
  author: { id: 'author', type: 'client', x: 20, y: 30, w: 90, h: 52, label: 'Author' },
  reader: { id: 'reader', type: 'client', x: 20, y: 368, w: 90, h: 52, label: 'Reader' },
  gateway: { id: 'gateway', type: 'gateway', x: 186, y: 30, w: 70, h: 390, label: 'API\ngateway' },
  // Tall, because it serves both paths: new posts from the gateway, and the Feed Service's requests for posts.
  postSvc: { id: 'postSvc', type: 'service', x: 316, y: 30, w: 130, h: 230, label: 'Post Service' },
  queue: { id: 'queue', type: 'queue', x: 510, y: 30, w: 100, h: 52, label: 'Queue', sublabel: 'e.g. Kafka' },
  workers: { id: 'workers', type: 'workers', x: 672, y: 30, w: 130, h: 52, label: 'Feed workers' },
  followSvc: { id: 'followSvc', type: 'service', x: 870, y: 30, w: 112, h: 52, label: 'Follow Service' },
  posts: { id: 'posts', type: 'database', x: 510, y: 104, w: 130, h: 64, label: 'Posts table' },
  postCache: { id: 'postCache', type: 'cache', x: 510, y: 196, w: 130, h: 64, label: 'Post cache' },
  feedCache: { id: 'feedCache', type: 'cache', x: 672, y: 196, w: 130, h: 64, label: 'Feed cache', sublabel: 'e.g. Redis' },
  follows: { id: 'follows', type: 'database', x: 870, y: 104, w: 112, h: 64, label: 'Follows table', sublabel: 'reverse index' },
  counts: { id: 'counts', type: 'database', x: 870, y: 196, w: 112, h: 64, label: 'Follower\ncounts table' },
  feedSvc: { id: 'feedSvc', type: 'service', x: 316, y: 368, w: 130, h: 52, label: 'Feed Service' },
} satisfies Record<string, NodeSpec>;

type EdgeId =
  | 'w1' | 'w2' | 'w3' | 'w4' | 'w5' | 'w6' | 'w7' | 'w8' | 'w9'
  | 'r1' | 'r2' | 'r3' | 'r4' | 'r5' | 'r7' | 'r8' | 'r9';

/** Fixed routes, shared by every version. Labels and step numbers vary by version. */
const ROUTE: Record<EdgeId, Point[]> = {
  // Write path
  w1: [anchor(N.author, 'right'), anchor(N.gateway, 'left', { y: 56 })],
  w2: [anchor(N.gateway, 'right', { y: 56 }), anchor(N.postSvc, 'left', { y: 56 })],
  w3: [anchor(N.postSvc, 'right', { y: 128 }), anchor(N.posts, 'left', { y: 128 })],
  w4: [anchor(N.postSvc, 'right', { y: 56 }), anchor(N.queue, 'left')],
  w5: [anchor(N.queue, 'right'), anchor(N.workers, 'left')],
  w6: [anchor(N.workers, 'right'), anchor(N.followSvc, 'left', { y: 56 })],
  w9: [anchor(N.followSvc, 'bottom', { x: 940 }), anchor(N.follows, 'top', { x: 940 })],
  w7: [anchor(N.workers, 'bottom'), anchor(N.feedCache, 'top')],
  w8: [anchor(N.postSvc, 'right', { y: 216 }), anchor(N.postCache, 'left', { y: 216 })],
  // Read path
  r1: [anchor(N.reader, 'right'), anchor(N.gateway, 'left', { y: 394 })],
  r2: [anchor(N.gateway, 'right', { y: 394 }), anchor(N.feedSvc, 'left')],
  r3: [anchor(N.feedSvc, 'right', { y: 400 }), [737, 400], anchor(N.feedCache, 'bottom')],
  r4: [anchor(N.feedSvc, 'top'), anchor(N.postSvc, 'bottom')],
  r5: [anchor(N.feedSvc, 'right', { y: 382 }), [839, 382], [839, 70], anchor(N.followSvc, 'left', { y: 70 })],
  r7: [anchor(N.postSvc, 'right', { y: 240 }), anchor(N.postCache, 'left', { y: 240 })],
  r8: [anchor(N.followSvc, 'bottom', { x: 904 }), anchor(N.follows, 'top', { x: 904 })],
  r9: [anchor(N.postSvc, 'right', { y: 148 }), anchor(N.posts, 'left', { y: 148 })],
};

function edge(id: EdgeId, extra: Omit<EdgeSpec, 'id' | 'flow' | 'points'> = {}): EdgeSpec {
  return { id, flow: id.startsWith('w') ? 'write' : 'read', points: ROUTE[id], ...extra };
}

const lbl = (text: string, x: number, y: number, anchorAt: 'start' | 'middle' | 'end' = 'middle') => ({
  label: { text, x, y, anchor: anchorAt },
});

const common = {
  w1: edge('w1', lbl('POST /posts', 148, 47)),
  w2: edge('w2'),
  w4: edge('w4', lbl('new post', 478, 47)),
  w6: edge('w6', lbl('followers', 839, 47)),
  w9: edge('w9'),
  r1: edge('r1', lbl('GET /feed', 148, 385)),
  r2: edge('r2'),
  r9: edge('r9'),
};

// ---------- The data model, one row per store or cache entry ----------
// Every row is the write-up's own. Each version's table shows all stores and tags the new rows.

export interface DataModelRow {
  id: string;
  store: string;
  key: string;
  value: string;
  example: string;
}

const DM = {
  posts: {
    id: 'posts',
    store: 'Posts table (Post Service)',
    key: 'postId',
    value: 'One post: author, content, media link, and time of creation',
    example: 'p881 → {authorId: bob, content, mediaUrl, createdAt}',
  },
  follows: {
    id: 'follows',
    store: 'Follows table (Follow Service)',
    key: 'followerId, followeeId',
    value: 'One follow: the follower follows the followee',
    example: 'alice, bob → {createdAt}',
  },
  feed: {
    id: 'feed',
    store: 'Feed cache (Feed Service)',
    key: 'feed:{userId}',
    value: 'Up to 500 post IDs, newest first',
    example: 'feed:alice → [p881, p870, p866, …]',
  },
  counts: {
    id: 'counts',
    store: 'Follower counts table (Follow Service)',
    key: 'userId',
    value: 'The number of followers of one account',
    example: 'dave → {followerCount: 100012}',
  },
  popular: {
    id: 'popular',
    store: 'Feed cache (Feed Service)',
    key: 'popular:{userId}',
    value: 'The popular accounts that the user follows',
    example: 'popular:alice → {star1, star2}',
  },
  mode: {
    id: 'mode',
    store: 'Feed cache (Feed Service)',
    key: 'mode:{accountId}',
    value: 'How the Feed Service delivers the account’s posts: push, both, or pull. No entry means push.',
    example: 'mode:star1 → pull',
  },
  post: {
    id: 'post',
    store: 'Post cache (Post Service)',
    key: 'post:{postId}',
    value: 'The content of one post',
    example: 'post:p903 → {authorId: star1, content, mediaUrl, createdAt}',
  },
  recent: {
    id: 'recent',
    store: 'Post cache (Post Service)',
    key: 'recent:{accountId}',
    value: 'The newest post IDs of one account that the Feed Service pulls',
    example: 'recent:star1 → [p903, p877, …]',
  },
} satisfies Record<string, DataModelRow>;

/** "Data model in version N": all stores, with the rows that version adds. */
export const newsFeedDataModel = {
  v1: { rows: [DM.posts, DM.follows], added: [] as string[] },
  v2: { rows: [DM.posts, DM.follows, DM.feed], added: ['feed'] },
  v3: { rows: [DM.posts, DM.follows, DM.feed, DM.counts, DM.popular, DM.mode], added: ['counts', 'popular', 'mode'] },
  v4: {
    rows: [DM.posts, DM.follows, DM.feed, DM.counts, DM.popular, DM.mode, DM.post, DM.recent],
    added: ['post', 'recent'],
  },
};

// ---------- What each part holds (shown when a reader selects it) ----------
// Every line is the write-up's own wording, or its facts gathered in one place.
// Nothing the write-up leaves unsaid (types, message fields) is filled in.

const KEYS = { columns: ['Key', 'Value', 'Example'], code: [0, 2] };
const API_TABLE = { columns: ['Call', 'Purpose', 'Notes'], code: [0] };
const API = {
  create: [
    'POST /posts with body {content, mediaUrl}',
    'Create a post',
    'Returns the new postId. The server sets it, with authorId (from the login token) and createdAt (from its own clock, because a phone’s clock can be wrong).',
  ],
  follow: [
    'PUT /user/following/{userId}',
    'Follow user {userId}',
    'No body: the path names the account to follow, and the login token names you. PUT, because following twice must have the same effect as following once (the call is idempotent).',
  ],
  unfollow: [
    'DELETE /user/following/{userId}',
    'Unfollow user {userId}',
    'Also idempotent. No body: in HTTP, a body on a DELETE has no defined meaning, and some servers reject it.',
  ],
  feed: ['GET /feed?cursor={c}&limit=20', 'Get the next page of the feed', 'Returns 20 posts and a nextCursor.'],
};
const rowsOf = (...rows: DataModelRow[]) => rows.map((r) => [r.key, r.value, r.example]);

const IDENTITY =
  'The caller’s identity comes from the login token in the request header, never from the body or the path. If it came from the request, one user could post as another.';
const MEDIA =
  'Photos and videos go to object storage (a store for large files, such as Amazon S3). Users load them through a CDN (servers near users that keep copies of popular files).';
const OWNER = 'Only the owner service reads or writes its table. Other services ask the owner through its API.';
const KV = 'A key-value database that spreads data across many machines, such as DynamoDB or Cassandra.';
const NO_SCHEMA = 'A key-value database also has no fixed schema, so the data model can grow with each version.';
const MEMORY =
  'Cache memory: 1 billion lists × 500 IDs × 8 bytes = 4 TB, before replication. 4 TB fits in memory on about 40 servers with 100 GB each.';
const QUEUE_SAVES = 'The Post Service saves the post. It then puts a “new post” message on a queue.';
const RETURNS = 'The author’s request returns as soon as the post is saved, without waiting for millions of copies.';
const ASK_FOLLOWERS = 'Feed workers ask the Follow Service for the author’s followers, which it reads from its reverse index.';
const PAST_END =
  'Each feed list holds only 500 IDs. A user who scrolls further gets older posts built the version 1 way (fan-out on read).';
const HOT_KEY =
  'A post from a popular account is read by millions of users at once. That makes it a hot key: one cache entry that gets more reads than one server can handle. The fix is to keep several copies of each hot entry on different cache servers, and spread the reads across them.';

const D = {
  author: {
    kind: 'Client',
    table: { ...API_TABLE, rows: [API.create] },
    notes: [IDENTITY],
    source: 'Steps 2 and 3 (API).',
  },
  reader: {
    kind: 'Client',
    table: { ...API_TABLE, rows: [API.feed] },
    notes: [
      'The client sends the time and ID of the last post it saw, and the server returns the next 20 older posts. A cursor marks a fixed point in the feed, so new posts cannot shift it.',
      IDENTITY,
    ],
    source: 'Steps 2 and 3 (API; why a cursor, not a page number).',
  },
  gateway: {
    kind: 'Entry point',
    summary: 'The single entry point. It checks the login token and sends each call to the right service.',
    table: { ...API_TABLE, rows: [API.create, API.follow, API.unfollow, API.feed] },
    notes: [IDENTITY],
    source: 'Step 4 (the parts); Steps 2 and 3 (API).',
  },
  postSvcV1: {
    kind: 'Service',
    summary: 'Owns the Posts table. It saves new posts, and answers other services’ requests for posts.',
    notes: [OWNER, MEDIA],
    source: 'Step 4 (the parts).',
  },
  postSvcV2: {
    kind: 'Service',
    summary: 'Owns the Posts table. It saves new posts, and answers other services’ requests for posts.',
    notes: [QUEUE_SAVES, RETURNS, 'To serve a feed, the Feed Service asks the Post Service for 20 posts, in one batch.', MEDIA],
    source: 'Step 4 (the parts); Deep dive 1.',
  },
  postSvcV3: {
    kind: 'Service',
    summary: 'Owns the Posts table. It saves new posts, and answers other services’ requests for posts.',
    notes: [
      QUEUE_SAVES,
      'The IDs of each popular account’s recent posts come from the Posts table. The Post Service reads them with its index on (authorId, createdAt).',
      MEDIA,
    ],
    source: 'Step 4 (the parts); Deep dives 1 and 2.',
  },
  postSvcV4: {
    kind: 'Service',
    summary:
      'Owns the Posts table and the post cache. It keeps the posts that users read most in memory, and reads the Posts table only for posts that are not in the cache.',
    notes: [
      'For a post that is not in the cache (a cache miss), it reads the Posts table, then puts the post into the cache for the next reader.',
      'When an account posts, the Post Service adds the new ID to the front of its recent-posts list, if the cache has one.',
      QUEUE_SAVES,
      MEDIA,
    ],
    source: 'Deep dive 3; the final design.',
  },
  followSvcV1: {
    kind: 'Service',
    summary: 'Owns the Follows table. It saves follows, and answers two questions: “whom does this user follow?” and “who follows this account?”',
    table: { ...API_TABLE, rows: [API.follow, API.unfollow] },
    notes: ['In version 1, the Feed Service asks the Follow Service whom the user follows.', OWNER],
    source: 'Step 4; Steps 2 and 3 (API).',
  },
  followSvcV2: {
    kind: 'Service',
    summary: 'Owns the Follows table. It saves follows, and answers two questions: “whom does this user follow?” and “who follows this account?”',
    table: { ...API_TABLE, rows: [API.follow, API.unfollow] },
    notes: [ASK_FOLLOWERS, OWNER],
    source: 'Step 4; Deep dive 1; Steps 2 and 3 (API).',
  },
  followSvcV3: {
    kind: 'Service',
    summary: 'Owns the Follows table and the follower counts table.',
    table: { ...API_TABLE, rows: [API.follow, API.unfollow] },
    notes: [
      'It keeps a running count for each account, and adds or subtracts 1 on each follow or unfollow.',
      'When a count passes 100,000, the Follow Service puts a “now popular” message on the queue.',
      'When a user follows or unfollows a popular account, the Follow Service puts a “follow” or “unfollow” message on the queue.',
      ASK_FOLLOWERS,
    ],
    source: 'Deep dives 1 and 2; the final design.',
  },
  postsV1: {
    kind: 'Table · key-value database',
    summary: KV,
    table: { ...KEYS, rows: rowsOf(DM.posts) },
    tableNote: NO_SCHEMA,
    notes: [
      'Owner: the Post Service. ' + OWNER,
      'A second index on (authorId, createdAt) lists one author’s recent posts.',
      'The first part of each post ID is the time the post was created, so a newer post has a bigger ID.',
    ],
    source: 'Step 4 (data model in version 1); the final design.',
  },
  followsV1: {
    kind: 'Table · key-value database',
    summary: 'A follow is a one-way link from a follower to a followee (the account being followed).',
    table: { ...KEYS, rows: rowsOf(DM.follows) },
    tableNote: NO_SCHEMA,
    notes: ['Owner: the Follow Service. ' + OWNER, 'A reverse index on followeeId answers “who follows this account?”'],
    source: 'Steps 2 and 3 (core entities); Step 4 (data model in version 1).',
  },
  counts: {
    kind: 'Table',
    summary: 'Owner: the Follow Service. The count belongs to the Follow Service, not to the User entity, because only the Follow Service sees follows.',
    table: { ...KEYS, rows: rowsOf(DM.counts) },
    notes: [
      'Counting the followers on every post is too slow: for an account with 100 million followers, that means reading 100 million rows for one post.',
      'So the Follow Service keeps a running count for each account, and adds or subtracts 1 on each follow or unfollow.',
    ],
    source: 'Deep dive 2 (where the follower count lives).',
  },
  queue: {
    kind: 'Queue · such as Kafka',
    summary: 'A waiting line of messages. The Post Service puts a “new post” message on it, and feed workers read each message.',
    notes: [
      RETURNS,
      'If a worker fails, the message stays in the queue and another worker retries it.',
      'A sudden burst of posts waits in the queue, instead of overloading the cache.',
    ],
    source: 'Deep dive 1 (why a queue sits in the middle).',
  },
  workersV2: {
    kind: 'Background programs of the Feed Service',
    steps: [
      'Feed workers read each message.',
      'They ask the Follow Service for the author’s followers, which it reads from its reverse index.',
      'For each follower, a worker adds the postId to the front of that follower’s feed list in the feed cache.',
    ],
    notes: ['Feed workers belong to the Feed Service, so only the Feed Service writes this cache.'],
    source: 'Deep dive 1.',
  },
  feedCacheV2: {
    kind: 'Cache · such as Redis',
    summary: 'Version 2 adds the feed cache, which the Feed Service owns. Each list keeps only the newest 500 IDs.',
    table: { ...KEYS, rows: rowsOf(DM.feed) },
    notes: [
      'Each list holds post IDs, not posts. The posts stay in the Posts table, so each post is stored once.',
      'Redis has a list type that fits: add the new ID at the front, then cut the list to 500 IDs.',
      MEMORY,
    ],
    source: 'Deep dive 1.',
  },
  feedCacheV3: {
    kind: 'Cache · such as Redis',
    summary: 'The Feed Service’s cache. It holds each user’s feed list and popular list, and the mode of each account that is not pushed.',
    table: { ...KEYS, rows: rowsOf(DM.feed, DM.popular, DM.mode) },
    notes: [
      'The popular list sits next to the user’s feed list, so that one request gets both. It costs 1 billion daily users × about 10 IDs × 8 bytes ≈ 80 GB. If the cache loses it, rebuild it with data from the Follow Service.',
      'When an account crosses the threshold, the Feed Service moves it through three stages, push, both, then pull, and keeps the stage in mode:{accountId}.',
      MEMORY,
    ],
    source: 'Deep dives 1 and 2; the glossary.',
  },
  postCache: {
    kind: 'Cache',
    summary: 'The Post Service’s cache. It holds the content of each post, found by post ID, and the recent-posts lists.',
    table: { ...KEYS, rows: rowsOf(DM.post, DM.recent) },
    notes: [
      HOT_KEY,
      'The recent-posts lists of popular accounts are hot keys too, so they get the same copies.',
      'A list that nobody reads for a day expires, so only the pulled accounts keep a list.',
      'One day of new posts is 500 million × 1 KB = 500 GB. So three days fit in memory on about 15 servers with 100 GB each, before replication.',
    ],
    source: 'Deep dive 3; the glossary.',
  },
  feedSvcV1: {
    kind: 'Service',
    summary: 'Builds the feed when a user asks for it. In version 1, it owns no table. It asks the Follow Service and the Post Service for the data.',
    steps: [
      'The Feed Service asks the Follow Service whom the user follows.',
      'It then asks the Post Service for each account’s recent posts, merges them by time, and returns the newest 20.',
    ],
    notes: ['A user who follows 2,000 accounts needs 2,000 lookups for every feed load: 20 seconds one after another, and slow even in parallel.'],
    source: 'Step 4; how the design got here.',
  },
  feedSvcV2: {
    kind: 'Service',
    summary: 'To serve a feed, the Feed Service reads the user’s list (one lookup), then asks the Post Service for those 20 posts, in one batch.',
    notes: ['Version 2 adds the feed cache, which the Feed Service owns. Its feed workers write it.', PAST_END],
    source: 'Deep dive 1.',
  },
  feedSvcV3: {
    kind: 'Service',
    summary:
      'On a feed load, the Feed Service reads the user’s ready-made list. It also asks the Post Service for the recent posts of each account in the popular list, then merges both by time.',
    notes: [
      'A typical user follows about 10 popular accounts. The merge then adds about 10 calls, not 2,000. They run in parallel, and with only 10 calls, a slow call is rare.',
      'When an account crosses the threshold, a background job of the Feed Service asks the Follow Service for the account’s followers, page by page, and adds the account to the popular list of each follower.',
    ],
    source: 'Deep dive 2.',
  },
  feedSvcV4: {
    kind: 'Service',
    summary: 'One page of Alice’s feed takes four steps:',
    steps: [
      'Get Alice’s feed list and popular list from the feed cache, in one request.',
      'Ask the Post Service for the recent-posts list of each popular account that she follows. It runs these reads in parallel.',
      'Merge all the lists by time, remove duplicates, and keep the newest 20 IDs that are older than the cursor.',
      'Ask the Post Service for those 20 posts, in one batch. It reads them from the post cache, and reads the Posts table only on a cache miss.',
    ],
    notes: [PAST_END],
    source: 'The final design; Deep dive 1.',
  },
} satisfies Record<string, NodeDetails>;

const postsV3: NodeDetails = {
  ...D.postsV1,
  notes: [
    ...D.postsV1.notes,
    'At 100,000 feed loads a second, that is 100,000 × 20 = 2 million post reads a second, and 100,000 × 10 = 1 million index reads a second.',
    'The database spreads posts across its machines by postId, so all reads of one post go to the same few machines.',
  ],
  source: 'Step 4 (data model in version 1); weakness of version 3.',
};

const postsV4: NodeDetails = {
  ...D.postsV1,
  notes: [...D.postsV1.notes, 'The Post Service reads the Posts table only for posts that are not in the cache.'],
  source: 'Step 4 (data model in version 1); Deep dive 3.',
};

const workersV3: NodeDetails = {
  ...D.workersV2,
  notes: [
    'Feed workers skip fan-out for popular accounts.',
    'A feed worker reads each “follow” or “unfollow” message, and adds the account to the user’s popular list, or removes it.',
    ...D.workersV2.notes,
  ],
  source: 'Deep dives 1 and 2.',
};

const DETAILS = {
  v1: {
    author: D.author,
    reader: D.reader,
    gateway: D.gateway,
    postSvc: D.postSvcV1,
    followSvc: D.followSvcV1,
    posts: D.postsV1,
    follows: D.followsV1,
    feedSvc: D.feedSvcV1,
  },
  v2: {
    author: D.author,
    reader: D.reader,
    gateway: D.gateway,
    postSvc: D.postSvcV2,
    queue: D.queue,
    workers: D.workersV2,
    followSvc: D.followSvcV2,
    posts: D.postsV1,
    feedCache: D.feedCacheV2,
    follows: D.followsV1,
    feedSvc: D.feedSvcV2,
  },
} satisfies Record<string, Record<string, NodeDetails>>;

const hybridDetails = (v: 3 | 4): Record<string, NodeDetails> => ({
  ...DETAILS.v2,
  postSvc: v === 3 ? D.postSvcV3 : D.postSvcV4,
  workers: workersV3,
  followSvc: D.followSvcV3,
  counts: D.counts,
  posts: v === 3 ? postsV3 : postsV4,
  feedCache: D.feedCacheV3,
  feedSvc: v === 3 ? D.feedSvcV3 : D.feedSvcV4,
  ...(v === 4 ? { postCache: D.postCache } : {}),
});

const write = (beats: Beat[]): FlowScript => ({ id: 'write', label: 'Write path', beats });
const read = (beats: Beat[]): FlowScript => ({ id: 'read', label: 'Read path', beats });

const SIZE = { width: 1000, height: 440 };

// ---------- Version 1: fan-out on read ----------

export const newsFeedV1: DiagramSpec = {
  id: 'news-feed-v1',
  title: 'Version 1 · the feed is built at read time',
  caption: 'The Feed Service runs steps 1 and 2 for every feed load.',
  note: 'Not drawn: object storage and the CDN.',
  details: DETAILS.v1,
  ...SIZE,
  nodes: [N.author, N.reader, N.gateway, N.postSvc, N.posts, N.followSvc, N.follows, N.feedSvc],
  edges: [
    common.w1,
    common.w2,
    edge('w3', lbl('save', 478, 120)),
    common.r1,
    common.r2,
    edge('r5', { ...lbl('whom the user follows', 640, 374), badge: { n: 1, x: 470, y: 382 } }),
    edge('r8'),
    edge('r4', { ...lbl('recent posts of\neach account', 393, 300, 'start'), badge: { n: 2, x: 381, y: 322 } }),
    common.r9,
  ],
  flows: [
    write([
      {
        moves: [{ path: ['w1', 'w2'] }],
        caption: 'The author sends POST /posts. The API gateway checks the login token and sends each call to the right service.',
      },
      { moves: [{ path: ['w3'] }], caption: 'The Post Service owns the Posts table. It saves new posts.' },
    ]),
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for a feed with GET /feed. The Feed Service builds the feed when a user asks for it.' },
      { moves: [{ path: ['r5', 'r8'], mode: 'roundtrip' }], caption: 'Step 1: the Feed Service asks the Follow Service whom the user follows.' },
      {
        moves: [{ path: ['r4', 'r9'], mode: 'roundtrip', copies: 5 }],
        caption:
          'Step 2: it then asks the Post Service for each account’s recent posts. For a user who follows 2,000 accounts, that is 2,000 calls to the Post Service, one for each account.',
      },
      { moves: [{ path: ['r1', 'r2'], mode: 'return' }], caption: 'It merges them by time, and returns the newest 20.' },
    ]),
  ],
};

// ---------- Version 2: fan-out on write ----------

export const newsFeedV2: DiagramSpec = {
  id: 'news-feed-v2',
  title: 'Version 2 · each feed is built in advance, when a post is created',
  caption: 'Each new post is copied to every follower’s feed in advance, so that reading a feed becomes a single lookup.',
  added: ['queue', 'workers', 'feedCache'],
  details: DETAILS.v2,
  ...SIZE,
  nodes: [N.author, N.reader, N.gateway, N.postSvc, N.queue, N.workers, N.followSvc, N.posts, N.feedCache, N.follows, N.feedSvc],
  edges: [
    common.w1,
    common.w2,
    edge('w3', { badge: { n: 1, x: 478, y: 128 } }),
    common.w4,
    edge('w5', { badge: { n: 2, x: 641, y: 56 } }),
    common.w6,
    common.w9,
    edge('w7', { ...lbl('add postId to\nfollowers’ lists', 749, 132, 'start'), badge: { n: 3, x: 737, y: 108 } }),
    common.r1,
    common.r2,
    edge('r3', { ...lbl('read the list: one lookup', 600, 392), badge: { n: 4, x: 470, y: 400 } }),
    edge('r4', lbl('20 posts in\none batch', 393, 300, 'start')),
    common.r9,
  ],
  flows: [
    write([
      {
        moves: [{ path: ['w1', 'w2'] }],
        caption: 'The author sends POST /posts. The API gateway checks the login token and sends the call to the Post Service.',
      },
      { moves: [{ path: ['w3'] }], caption: 'The Post Service saves the post.' },
      { moves: [{ path: ['w4'] }], caption: `It then puts a “new post” message on a queue. ${RETURNS}` },
      { moves: [{ path: ['w5'] }], caption: 'Feed workers (background programs of the Feed Service) read each message.' },
      {
        moves: [{ path: ['w6', 'w9'], mode: 'roundtrip' }],
        caption: 'They ask the Follow Service for the author’s followers, which it reads from its reverse index.',
      },
      {
        moves: [{ path: ['w7'], copies: 5 }],
        caption:
          'For each follower, a worker adds the postId to the front of that follower’s feed list in the feed cache. Each list keeps only the newest 500 IDs.',
      },
    ]),
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for the next page with GET /feed. The gateway sends the call to the Feed Service.' },
      { moves: [{ path: ['r3'], mode: 'roundtrip' }], caption: 'To serve a feed, the Feed Service reads the user’s list: one lookup.' },
      { moves: [{ path: ['r4', 'r9'], mode: 'roundtrip' }], caption: 'Then it asks the Post Service for those 20 posts, in one batch.' },
    ]),
  ],
};

// ---------- Versions 3 and 4 share the hybrid write path ----------

const hybridWriteBeats: Beat[] = [
  {
    moves: [{ path: ['w1', 'w2'] }],
    caption: 'The author sends POST /posts. The API gateway sends the call to the Post Service.',
  },
  { moves: [{ path: ['w3'] }], caption: 'The Post Service saves the post.' },
  { moves: [{ path: ['w4'] }], caption: 'It then puts a “new post” message on a queue.' },
  { moves: [{ path: ['w5'] }], caption: 'Feed workers read each message. Feed workers skip fan-out for popular accounts.' },
  {
    moves: [{ path: ['w6', 'w9'], mode: 'roundtrip' }],
    caption: 'Posts from ordinary accounts are pushed: the workers ask the Follow Service for the author’s followers.',
  },
  {
    moves: [{ path: ['w7'], copies: 5 }],
    caption: 'For each follower, a worker adds the postId to the front of that follower’s feed list.',
  },
];

const hybridWriteEdges = [
  common.w1,
  common.w2,
  edge('w3', lbl('save', 478, 120)),
  common.w4,
  edge('w5'),
  common.w6,
  common.w9,
  edge('w7', lbl('add postId to\nfollowers’ lists', 749, 132, 'start')),
];

// ---------- Version 3: the hybrid ----------

export const newsFeedV3: DiagramSpec = {
  id: 'news-feed-v3',
  title: 'Version 3 · posts from very popular accounts are pulled at read time',
  caption: 'Push posts from ordinary accounts, but pull posts from very popular accounts when a follower opens the feed.',
  added: ['counts'],
  details: hybridDetails(3),
  ...SIZE,
  nodes: [
    N.author,
    N.reader,
    N.gateway,
    N.postSvc,
    N.queue,
    N.workers,
    N.followSvc,
    N.posts,
    { ...N.feedCache, sublabel: '+ popular lists' },
    N.follows,
    N.counts,
    N.feedSvc,
  ],
  edges: [
    ...hybridWriteEdges,
    common.r1,
    common.r2,
    edge('r3', lbl('feed list + popular list', 590, 392)),
    edge('r4', lbl('recent posts of popular\naccounts, then 20 posts', 393, 300, 'start')),
    common.r9,
  ],
  flows: [
    write(hybridWriteBeats),
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for the next page with GET /feed. The gateway sends the call to the Feed Service.' },
      {
        moves: [{ path: ['r3'], mode: 'roundtrip' }],
        caption:
          'The Feed Service reads the user’s ready-made list. The popular list sits next to it in the feed cache, so one request gets both.',
      },
      {
        moves: [{ path: ['r4', 'r9'], mode: 'roundtrip', copies: 2 }],
        caption:
          'It also asks the Post Service for the recent posts of each account in the popular list, then merges both by time. The Post Service reads them with its index on (authorId, createdAt).',
      },
      {
        moves: [{ path: ['r4', 'r9'], mode: 'roundtrip' }],
        caption: 'The page needs 20 post bodies, and the Post Service reads them from the Posts table.',
      },
    ]),
  ],
};

// ---------- Version 4: the final design ----------

export const newsFeedV4: DiagramSpec = {
  id: 'news-feed-v4',
  title: 'Final design · write path on top, read path below',
  caption:
    'On the write path, the Post Service saves a new post and queues it, and feed workers copy its ID into followers’ feed lists. On the read path, the Feed Service reads the user’s lists from the feed cache. It then asks the Post Service for the popular accounts’ posts and for the post details. Each store has one owner: the Follow Service owns the Follows table and the follower counts table, the Feed Service owns the feed cache, and the Post Service owns the Posts table and the post cache.',
  added: ['postCache'],
  details: hybridDetails(4),
  ...SIZE,
  nodes: [
    N.author,
    N.reader,
    N.gateway,
    N.postSvc,
    N.queue,
    N.workers,
    N.followSvc,
    N.posts,
    { ...N.postCache, sublabel: 'copies of hot keys' },
    { ...N.feedCache, sublabel: '+ popular lists' },
    N.follows,
    N.counts,
    N.feedSvc,
  ],
  edges: [
    ...hybridWriteEdges,
    edge('w8'),
    common.r1,
    common.r2,
    edge('r3', lbl('feed list + popular list', 590, 392)),
    edge('r4', lbl('recent-posts lists,\nthen 20 posts', 393, 300, 'start')),
    edge('r7'),
    common.r9,
  ],
  flows: [
    write([
      ...hybridWriteBeats,
      {
        moves: [{ path: ['w8'] }],
        caption: 'When an account posts, the Post Service adds the new ID to the front of its recent-posts list, if the cache has one.',
      },
    ]),
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for the next page with GET /feed. The gateway sends the call to the Feed Service.' },
      {
        moves: [{ path: ['r3'], mode: 'roundtrip' }],
        caption: 'Get the user’s feed list and popular list from the feed cache, in one request.',
      },
      {
        moves: [{ path: ['r4', 'r7'], mode: 'roundtrip', copies: 2 }],
        caption: 'Ask the Post Service for the recent-posts list of each popular account that the user follows. It runs these reads in parallel.',
      },
      { moves: [], caption: 'Merge all the lists by time, remove duplicates, and keep the newest 20 IDs that are older than the cursor.' },
      {
        moves: [{ path: ['r4', 'r7'], mode: 'roundtrip' }],
        caption: 'Ask the Post Service for those 20 posts, in one batch. It reads them from the post cache.',
      },
      { moves: [{ path: ['r9'], mode: 'roundtrip' }], caption: 'It reads the Posts table only on a cache miss.' },
    ]),
  ],
};

/** For the "How the design got here" switcher. */
export const newsFeedVersions = [
  { tab: 'Version 1', hint: 'fan-out on read', spec: newsFeedV1 },
  { tab: 'Version 2', hint: 'fan-out on write', spec: newsFeedV2 },
  { tab: 'Version 3', hint: 'hybrid', spec: newsFeedV3 },
  { tab: 'Version 4', hint: 'final', spec: newsFeedV4 },
];
