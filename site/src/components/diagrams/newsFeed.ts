import type { Beat, DiagramSpec, EdgeSpec, FlowScript, NodeDetails, NodeSpec, Point } from '../kit/model';
import { anchor } from '../kit/model';

/**
 * News Feed, versions 1 to 4. Every version uses the same layout, so a part keeps its
 * place as the design grows: write path on top, read path below, stores in the middle.
 * Captions are the worked example's own sentences, lightly joined.
 */

const N = {
  author: { id: 'author', type: 'client', x: 20, y: 30, w: 90, h: 52, label: 'Author' },
  reader: { id: 'reader', type: 'client', x: 20, y: 354, w: 90, h: 52, label: 'Reader' },
  gateway: { id: 'gateway', type: 'gateway', x: 186, y: 30, w: 70, h: 376, label: 'API\ngateway' },
  postSvc: { id: 'postSvc', type: 'service', x: 316, y: 30, w: 130, h: 52, label: 'Post Service' },
  queue: { id: 'queue', type: 'queue', x: 522, y: 30, w: 110, h: 52, label: 'Queue', sublabel: 'e.g. Kafka' },
  workers: { id: 'workers', type: 'workers', x: 692, y: 30, w: 130, h: 52, label: 'Feed workers' },
  posts: { id: 'posts', type: 'database', x: 316, y: 186, w: 130, h: 64, label: 'Posts table' },
  postCache: { id: 'postCache', type: 'cache', x: 515, y: 186, w: 124, h: 64, label: 'Post cache' },
  feedCache: { id: 'feedCache', type: 'cache', x: 692, y: 186, w: 130, h: 64, label: 'Feed cache', sublabel: 'e.g. Redis' },
  follows: { id: 'follows', type: 'database', x: 862, y: 186, w: 118, h: 64, label: 'Follows table', sublabel: 'reverse index' },
  feedSvc: { id: 'feedSvc', type: 'service', x: 316, y: 354, w: 130, h: 52, label: 'Feed Service' },
} satisfies Record<string, NodeSpec>;

type EdgeId = 'w1' | 'w2' | 'w3' | 'w4' | 'w5' | 'w6' | 'w7' | 'w8' | 'r1' | 'r2' | 'r3' | 'r4' | 'r5' | 'r6';

/** Fixed routes, shared by every version. Labels and step numbers vary by version. */
const ROUTE: Record<EdgeId, Point[]> = {
  w1: [anchor(N.author, 'right'), anchor(N.gateway, 'left', { y: 56 })],
  w2: [anchor(N.gateway, 'right', { y: 56 }), anchor(N.postSvc, 'left')],
  w3: [anchor(N.postSvc, 'bottom'), anchor(N.posts, 'top')],
  w4: [anchor(N.postSvc, 'right'), anchor(N.queue, 'left')],
  w5: [anchor(N.queue, 'right'), anchor(N.workers, 'left')],
  w6: [anchor(N.workers, 'right'), [921, 56], anchor(N.follows, 'top')],
  w7: [anchor(N.workers, 'bottom'), anchor(N.feedCache, 'top')],
  w8: [anchor(N.postSvc, 'bottom', { x: 430 }), [430, 140], [577, 140], anchor(N.postCache, 'top')],
  r1: [anchor(N.reader, 'right'), anchor(N.gateway, 'left', { y: 380 })],
  r2: [anchor(N.gateway, 'right', { y: 380 }), anchor(N.feedSvc, 'left')],
  r3: [anchor(N.feedSvc, 'right', { y: 392 }), [757, 392], anchor(N.feedCache, 'bottom')],
  r4: [anchor(N.feedSvc, 'top'), anchor(N.posts, 'bottom')],
  r5: [anchor(N.feedSvc, 'right', { y: 392 }), [921, 392], anchor(N.follows, 'bottom')],
  r6: [anchor(N.feedSvc, 'right', { y: 368 }), [577, 368], anchor(N.postCache, 'bottom')],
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
  w4: edge('w4', lbl('new post', 484, 46)),
  w6: edge('w6', lbl('look up\nfollowers', 931, 112, 'start')),
  r1: edge('r1', lbl('GET /feed', 148, 371)),
  r2: edge('r2'),
};

// ---------- What each part holds (shown when a reader selects it) ----------
// Every line is the write-up's own wording, or its facts gathered in one place.
// Nothing the write-up leaves unsaid (types, message fields) is filled in.

const API_TABLE = { columns: ['Call', 'Purpose', 'Notes'], code: [0] };
const API = {
  create: ['POST /posts with body {content, mediaUrl}', 'Create a post', 'Returns the new postId'],
  follow: [
    'PUT /users/{id}/followers',
    'Follow user {id}',
    'PUT, because following twice must have the same effect as following once (the call is idempotent)',
  ],
  unfollow: ['DELETE /users/{id}/followers', 'Unfollow user {id}', 'Also idempotent'],
  feed: ['GET /feed?cursor={c}&limit=20', 'Get the next page of the feed', 'Returns 20 posts and a nextCursor; Deep dive 3 explains the cursor'],
};
const IDENTITY =
  'The caller’s identity comes from the login token in the request header, never from the body. If it came from the body, one user could post as another.';
const MEDIA =
  'Photos and videos go to object storage (a store for large files, such as Amazon S3). Users load them through a CDN (servers near users that keep copies of popular files).';
const KV = 'A key-value database that spreads data across many machines, such as DynamoDB or Cassandra.';
const FIELDS = { columns: ['Field', 'Notes'], code: [0] };
const KEYS = { columns: ['Key', 'Value', 'Example for Alice'], code: [0, 2] };
const ROW = {
  feedV2: ['feed:{userId}', 'Up to 500 post IDs, newest first', 'feed:alice → [p881, p870, p866, …]'],
  feed: ['feed:{userId}', 'Up to 500 post IDs from ordinary accounts, newest first', 'feed:alice → [p881, p870, p866, …]'],
  popular: ['popular:{userId}', 'The popular accounts that the user follows', 'popular:alice → {star1, star2}'],
  recent: ['recent:{accountId}', 'The newest post IDs of one popular account, newest first', 'recent:star1 → [p903, p877, …]'],
  post: ['post:{postId}', 'The content of one post: author, text, media link, and time', 'post:p903 → {author: star1, text, mediaUrl, createdAt}'],
};
const MEMORY = 'Memory: 1 billion lists × 500 IDs × 8 bytes = 4 TB, before replication. It fits in memory on about 40 servers with 100 GB each.';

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
    notes: [IDENTITY],
    source: 'Steps 2 and 3 (API).',
  },
  gateway: {
    kind: 'Entry point',
    summary: 'The single entry point. It checks the login token and sends each call to the right service.',
    table: { ...API_TABLE, rows: [API.create, API.follow, API.unfollow, API.feed] },
    notes: [IDENTITY],
    source: 'Step 4 (the parts); Steps 2 and 3 (API).',
  },
  postSvcV1: { kind: 'Service', summary: 'Saves posts in the Posts table.', notes: [MEDIA], source: 'Step 4 (the parts).' },
  postSvcV2: {
    kind: 'Service',
    summary: 'The Post Service saves the post. It then puts a “new post” message on a queue.',
    notes: ['The author’s request returns as soon as the post is saved, without waiting for millions of copies.', MEDIA],
    source: 'Deep dive 1; Step 4 (the parts).',
  },
  postSvcV3: {
    kind: 'Service',
    summary: 'The Post Service saves the post. It then puts a “new post” message on a queue.',
    notes: [
      'When a popular account posts, the Post Service adds the new ID to the front of its list (its recent-posts list).',
      'The author’s request returns as soon as the post is saved, without waiting for millions of copies.',
      MEDIA,
    ],
    source: 'Deep dives 1 and 2; Step 4 (the parts).',
  },
  feedSvcV1: {
    kind: 'Service',
    summary: 'Builds the feed when a user asks for it.',
    steps: [
      'The Feed Service asks the Follows table whom the user follows.',
      'It then fetches each account’s recent posts, merges them by time, and returns the newest 20.',
    ],
    notes: ['A user who follows 2,000 accounts needs 2,000 lookups for every feed load.'],
    source: 'Step 4.',
  },
  feedSvcV2: {
    kind: 'Service',
    summary: 'To serve a feed, the Feed Service reads the user’s list (one lookup), then fetches those 20 posts in one batch.',
    source: 'Deep dive 1.',
  },
  feedSvcV3: {
    kind: 'Service',
    summary:
      'On a feed load, the Feed Service reads the user’s ready-made list. It also reads the recent posts of each popular account the user follows, then merges both by time.',
    notes: [
      'A typical user follows only a few popular accounts. The merge then adds a few cache lookups, not thousands, and they can run in parallel.',
      'Each page needs 20 post bodies, and version 3 reads them from the Posts table.',
    ],
    source: 'Deep dive 2.',
  },
  feedSvcV4: {
    kind: 'Service',
    summary: 'One page of Alice’s feed takes four steps:',
    steps: [
      'Get Alice’s feed list and popular list from the feed cache, in one request.',
      'Get the recent-posts list of each popular account that she follows. Run these reads in parallel.',
      'Merge all the lists by time, remove duplicates, and keep the newest 20 IDs.',
      'Get those 20 posts from the post cache in one batch. If a post is not in the cache, read it from the Posts table.',
    ],
    notes: ['Each cached list holds only 500 IDs. A user who scrolls further gets older posts built the version 1 way (fan-out on read).'],
    source: 'The final design; Deep dive 3.',
  },
  postsV1: {
    kind: 'Table · key-value database',
    summary: KV,
    table: {
      ...FIELDS,
      rows: [
        ['postId', 'The key: 8 bytes, starting with the time the post was created, so a newer post has a bigger ID'],
        ['authorId', 'The author'],
        ['content', 'The content'],
        ['mediaUrl', 'An optional media link'],
        ['createdAt', 'The time of creation'],
      ],
    },
    tableNote: 'The fields the write-up names. It gives no types, apart from the size of postId. A post is about 1 KB.',
    notes: ['A second index on (authorId, createdAt) lists one author’s recent posts.'],
    source: 'Step 4 (the data stores); Steps 2 and 3 (core entities and API).',
  },
  followsV1: {
    kind: 'Table · key-value database',
    summary: 'A follow is a one-way link from a follower to a followee (the account being followed). The Follow Service saves follows here.',
    table: {
      ...FIELDS,
      rows: [
        ['followerId', 'The key, first part'],
        ['followeeId', 'The key, second part: the account being followed'],
      ],
    },
    tableNote: 'The key is followerId, then followeeId. The write-up names no other fields.',
    notes: ['A reverse index on followeeId answers “who follows this account?”', 'In version 1, the Feed Service asks the Follows table whom the user follows.'],
    source: 'Step 4 (the data stores); Steps 2 and 3 (core entities).',
  },
  queue: {
    kind: 'Queue · such as Kafka',
    summary: 'A waiting line of messages. The Post Service puts a “new post” message on it, and feed workers read each message.',
    notes: [
      'The author’s request returns as soon as the post is saved, without waiting for millions of copies.',
      'If a worker fails, the message stays in the queue and another worker retries it.',
      'A sudden burst of posts waits in the queue, instead of overloading the cache.',
    ],
    source: 'Deep dive 1 (why a queue sits in the middle).',
  },
  workersV2: {
    kind: 'Background programs',
    steps: [
      'Feed workers read each message.',
      'They look up the author’s followers in the reverse index.',
      'For each follower, a worker adds the postId to the front of that follower’s feed list.',
    ],
    source: 'Deep dive 1.',
  },
  feedCacheV2: {
    kind: 'Cache · such as Redis',
    summary: 'Fast in-memory storage. Each list keeps only the newest 500 IDs.',
    table: { ...KEYS, rows: [ROW.feedV2] },
    notes: [MEMORY],
    source: 'Deep dive 1; the final design (what the cache holds).',
  },
  feedCacheV3: {
    kind: 'Cache · such as Redis',
    summary: 'The cache that holds each user’s feed list and popular list, side by side, so that one request gets both.',
    table: { ...KEYS, rows: [ROW.feed, ROW.popular] },
    notes: [
      MEMORY,
      'The popular list costs 1 billion daily users × about 10 IDs × 8 bytes ≈ 80 GB. It needs no table of its own. If the cache loses it, rebuild it from the Follows table.',
    ],
    source: 'Deep dives 1 and 2; the final design (what the cache holds).',
  },
  recentLists: {
    kind: 'Cache',
    summary: 'A cache keeps one list for each popular account: the IDs of its newest posts, newest first.',
    table: { ...KEYS, rows: [ROW.recent] },
    notes: [
      'When a popular account posts, the Post Service adds the new ID to the front of its list.',
      'The IDs of each popular account’s recent posts stay in the cache all the time, because millions of followers read them.',
      'The Posts table can answer with its index on (authorId, createdAt), but millions of followers would read the same rows.',
    ],
    source: 'Deep dive 2 (the recent-posts list); the final design (what the cache holds).',
  },
  postCache: {
    kind: 'Cache',
    summary: 'A post cache keyed by postId, with the Posts table behind it. It also holds the recent-posts lists from version 3.',
    table: { ...KEYS, rows: [ROW.recent, ROW.post] },
    notes: [
      'A post from a popular account is read by millions of users at once. That makes it a hot key: one cache entry that gets more reads than one server can handle. The fix is to keep several copies of each hot entry on different cache servers, and spread the reads across them.',
      'The recent-posts lists are hot keys too, so they get the same copies.',
      'If a post is not in the cache, read it from the Posts table.',
    ],
    source: 'Deep dive 3 (post cache); the final design (what the cache holds).',
  },
} satisfies Record<string, NodeDetails>;

const DETAILS = {
  v1: { author: D.author, reader: D.reader, gateway: D.gateway, postSvc: D.postSvcV1, feedSvc: D.feedSvcV1, posts: D.postsV1, follows: D.followsV1 },
  v2: {
    author: D.author,
    reader: D.reader,
    gateway: D.gateway,
    postSvc: D.postSvcV2,
    queue: D.queue,
    workers: D.workersV2,
    posts: D.postsV1,
    feedCache: D.feedCacheV2,
    follows: { ...D.followsV1, notes: [D.followsV1.notes[0], 'Feed workers look up the author’s followers in the reverse index.'] },
    feedSvc: D.feedSvcV2,
  },
} satisfies Record<string, Record<string, NodeDetails>>;

const hybridDetails = (v: 3 | 4): Record<string, NodeDetails> => ({
  ...DETAILS.v2,
  postSvc: D.postSvcV3,
  workers: {
    ...D.workersV2,
    notes: ['Mark an account as popular when its followers pass a threshold, for example 100,000. Feed workers skip fan-out for popular accounts.'],
    source: 'Deep dives 1 and 2.',
  },
  follows: {
    ...D.followsV1,
    notes: [
      D.followsV1.notes[0],
      'Feed workers look up the author’s followers in the reverse index.',
      'When an account crosses the threshold, a background job uses the reverse index to find the account’s followers. If the cache loses a popular list, rebuild it from the Follows table.',
    ],
    source: 'Step 4 (the data stores); Deep dives 1 and 2.',
  },
  posts:
    v === 3
      ? {
          ...D.postsV1,
          notes: [
            D.postsV1.notes[0],
            'Each page needs 20 post bodies, read from here: 115,000 feed loads a second × 20 posts = 2.3 million database reads a second.',
            'The database spreads posts across its machines by postId, so all reads of one post go to the same few machines.',
          ],
          source: 'Step 4 (the data stores); weakness of version 3.',
        }
      : {
          ...D.postsV1,
          notes: [D.postsV1.notes[0], 'The post cache sits in front of it. If a post is not in the cache, read it from the Posts table.'],
          source: 'Step 4 (the data stores); Deep dive 3.',
        },
  feedCache: D.feedCacheV3,
  postCache: v === 3 ? D.recentLists : D.postCache,
  feedSvc: v === 3 ? D.feedSvcV3 : D.feedSvcV4,
  reader:
    v === 3
      ? D.reader
      : {
          ...D.reader,
          notes: ['Cursor paging: the client sends the time and ID of the last post it saw. The server returns the next 20 older posts.', IDENTITY],
          source: 'Steps 2 and 3 (API); Deep dive 3 (cursor paging).',
        },
});

const write = (beats: Beat[]): FlowScript => ({ id: 'write', label: 'Write path', beats });
const read = (beats: Beat[]): FlowScript => ({ id: 'read', label: 'Read path', beats });

const SIZE = { width: 1000, height: 430 };

// ---------- Version 1: fan-out on read ----------

export const newsFeedV1: DiagramSpec = {
  id: 'news-feed-v1',
  title: 'Version 1 · the feed is built at read time',
  caption:
    'The Feed Service runs steps 1 and 2 for every feed load. Step 2 repeats once for each followed account, and that repetition is the weakness.',
  note: 'Not drawn: the Follow Service, object storage and the CDN.',
  details: DETAILS.v1,
  ...SIZE,
  nodes: [N.author, N.reader, N.gateway, N.postSvc, N.posts, N.follows, N.feedSvc],
  edges: [
    common.w1,
    common.w2,
    edge('w3', lbl('save', 393, 146, 'start')),
    common.r1,
    common.r2,
    edge('r5', { ...lbl('whom the user follows', 684, 383), badge: { n: 1, x: 478, y: 392 } }),
    edge('r4', { ...lbl('recent posts of\neach account', 393, 296, 'start'), badge: { n: 2, x: 381, y: 330 } }),
  ],
  flows: [
    write([
      {
        moves: [{ path: ['w1', 'w2'] }],
        caption: 'The author sends POST /posts. The API gateway checks the login token and sends each call to the right service.',
      },
      { moves: [{ path: ['w3'] }], caption: 'The Post Service saves posts in the Posts table.' },
    ]),
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for a feed with GET /feed. The Feed Service builds the feed when a user asks for it.' },
      { moves: [{ path: ['r5'], mode: 'roundtrip' }], caption: 'Step 1: the Feed Service asks the Follows table whom the user follows.' },
      {
        moves: [{ path: ['r4'], mode: 'roundtrip', copies: 5 }],
        caption: 'Step 2: it fetches each account’s recent posts. This step repeats once for each followed account.',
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
  nodes: [N.author, N.reader, N.gateway, N.postSvc, N.queue, N.workers, N.posts, N.feedCache, N.follows, N.feedSvc],
  edges: [
    common.w1,
    common.w2,
    edge('w3', { ...lbl('save', 393, 146, 'start'), badge: { n: 1, x: 381, y: 112 } }),
    common.w4,
    edge('w5', { badge: { n: 2, x: 662, y: 56 } }),
    common.w6,
    edge('w7', { ...lbl('add postId to each\nfollower’s list', 745, 132, 'end'), badge: { n: 3, x: 757, y: 108 } }),
    common.r1,
    common.r2,
    edge('r3', { ...lbl('read the list: one lookup', 608, 383), badge: { n: 4, x: 478, y: 392 } }),
    edge('r4', lbl('fetch 20 posts\nin one batch', 393, 296, 'start')),
  ],
  flows: [
    write([
      {
        moves: [{ path: ['w1', 'w2'] }],
        caption: 'The author sends POST /posts. The API gateway checks the login token and sends the call to the Post Service.',
      },
      { moves: [{ path: ['w3'] }], caption: 'The Post Service saves the post in the Posts table.' },
      {
        moves: [{ path: ['w4'] }],
        caption:
          'It then puts a “new post” message on a queue. The author’s request returns as soon as the post is saved, without waiting for millions of copies.',
      },
      { moves: [{ path: ['w5'] }], caption: 'Feed workers (background programs) read each message.' },
      { moves: [{ path: ['w6'], mode: 'roundtrip' }], caption: 'They look up the author’s followers in the reverse index.' },
      {
        moves: [{ path: ['w7'], copies: 5 }],
        caption:
          'For each follower, a worker adds the postId to the front of that follower’s feed list in the cache. Each list keeps only the newest 500 IDs.',
      },
    ]),
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for the next page with GET /feed. The gateway sends the call to the Feed Service.' },
      { moves: [{ path: ['r3'], mode: 'roundtrip' }], caption: 'To serve a feed, the Feed Service reads the user’s list: one lookup.' },
      { moves: [{ path: ['r4'], mode: 'roundtrip' }], caption: 'Then it fetches those 20 posts in one batch.' },
    ]),
  ],
};

// ---------- Versions 3 and 4 share the hybrid write path ----------

const hybridWrite = write([
  {
    moves: [{ path: ['w1', 'w2'] }],
    caption: 'The author sends POST /posts. The API gateway sends the call to the Post Service.',
  },
  { moves: [{ path: ['w3'] }], caption: 'The Post Service saves the post in the Posts table.' },
  { moves: [{ path: ['w4'] }], caption: 'It then puts a “new post” message on a queue.' },
  { moves: [{ path: ['w5'] }], caption: 'Feed workers read each message. Feed workers skip fan-out for popular accounts.' },
  {
    moves: [{ path: ['w6'], mode: 'roundtrip' }],
    caption: 'Posts from ordinary accounts are pushed: the workers look up the author’s followers in the reverse index.',
  },
  {
    moves: [{ path: ['w7'], copies: 5 }],
    caption: 'For each follower, a worker adds the postId to the front of that follower’s feed list.',
  },
  {
    moves: [{ path: ['w8'] }],
    caption: 'When a popular account posts, the Post Service adds the new ID to the front of its recent-posts list.',
  },
]);

const hybridWriteEdges = [
  common.w1,
  common.w2,
  edge('w3', lbl('save', 393, 146, 'start')),
  common.w4,
  edge('w5'),
  common.w6,
  edge('w7', lbl('add postId to each\nfollower’s list', 745, 132, 'end')),
  edge('w8', lbl('popular account:\nadd the new ID', 440, 112, 'start')),
];

// ---------- Version 3: the hybrid ----------

export const newsFeedV3: DiagramSpec = {
  id: 'news-feed-v3',
  title: 'Version 3 · posts from very popular accounts are pulled at read time',
  caption: 'Push posts from ordinary accounts, but pull posts from very popular accounts when a follower opens the feed.',
  added: ['postCache'],
  details: hybridDetails(3),
  ...SIZE,
  nodes: [
    N.author,
    N.reader,
    N.gateway,
    N.postSvc,
    N.queue,
    N.workers,
    N.posts,
    { ...N.postCache, label: 'Recent-posts\nlists' },
    { ...N.feedCache, sublabel: '+ popular lists' },
    N.follows,
    N.feedSvc,
  ],
  edges: [
    ...hybridWriteEdges,
    common.r1,
    common.r2,
    edge('r3', lbl('feed list + popular list', 667, 383)),
    edge('r6', lbl('recent posts of\npopular accounts', 587, 300, 'start')),
    edge('r4', lbl('20 posts', 393, 300, 'start')),
  ],
  flows: [
    hybridWrite,
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for the next page with GET /feed. The gateway sends the call to the Feed Service.' },
      {
        moves: [{ path: ['r3'], mode: 'roundtrip' }],
        caption:
          'The Feed Service reads the user’s ready-made list. The popular list sits next to it in the feed cache, so one request gets both.',
      },
      {
        moves: [{ path: ['r6'], mode: 'roundtrip', copies: 2 }],
        caption: 'It also reads the recent posts of each popular account the user follows, then merges both by time.',
      },
      {
        moves: [{ path: ['r4'], mode: 'roundtrip' }],
        caption: 'Each page needs 20 post bodies, and version 3 reads them from the Posts table.',
      },
    ]),
  ],
};

// ---------- Version 4: the final design ----------

export const newsFeedV4: DiagramSpec = {
  id: 'news-feed-v4',
  title: 'Final design · write path on top, read path below',
  caption:
    'On the write path, a new post is saved, queued, and copied into followers’ lists. On the read path, a feed load reads the user’s list, then the post details and the popular accounts’ posts.',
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
    N.posts,
    { ...N.postCache, sublabel: 'copies of hot keys' },
    { ...N.feedCache, sublabel: '+ popular lists' },
    N.follows,
    N.feedSvc,
  ],
  edges: [
    ...hybridWriteEdges,
    common.r1,
    common.r2,
    edge('r3', lbl('feed list + popular list', 667, 383)),
    edge('r6', lbl('recent-posts lists,\nthen 20 posts', 587, 300, 'start')),
    edge('r4', lbl('only if a post\nis not cached', 393, 296, 'start')),
  ],
  flows: [
    hybridWrite,
    read([
      { moves: [{ path: ['r1', 'r2'] }], caption: 'A reader asks for the next page with GET /feed. The gateway sends the call to the Feed Service.' },
      {
        moves: [{ path: ['r3'], mode: 'roundtrip' }],
        caption: 'Get the user’s feed list and popular list from the feed cache, in one request.',
      },
      {
        moves: [{ path: ['r6'], mode: 'roundtrip', copies: 2 }],
        caption: 'Get the recent-posts list of each popular account that the user follows. Run these reads in parallel.',
      },
      { moves: [], caption: 'Merge all the lists by time, remove duplicates, and keep the newest 20 IDs.' },
      { moves: [{ path: ['r6'], mode: 'roundtrip' }], caption: 'Get those 20 posts from the post cache in one batch.' },
      { moves: [{ path: ['r4'], mode: 'roundtrip' }], caption: 'If a post is not in the cache, read it from the Posts table.' },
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
