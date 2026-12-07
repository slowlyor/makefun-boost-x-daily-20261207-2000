// Entry program for the make.fun "Boost make.fun's newest posts on X" bounty
// (boost-x-daily-20261207-2000). Node 22, standard library only.
//
// What it does: reads POSTS.json from the repository root, checks it is the
// list form {"posts": [...]} with 1 to 4 post addresses, and writes the same
// bytes to the output directory as POSTS.json. It prints nothing on success
// and exits 0. Nothing it writes is scored: the house reads POSTS.json from
// the repository and the posts themselves from X.
//
// The run is deterministic: the same input bytes always produce the same
// output bytes, and it touches no network, no clock and no file outside the
// repository and the output directory.
//
// Local run (from the repository root):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POSTS_PATH = join(BOT_DIR, 'POSTS.json');
const OUTPUT_PATH = join(OUTPUT_DIR, 'POSTS.json');

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// A post address as X shows it: https://x.com/<handle>/status/<id> (or the
// same on twitter.com, with an optional www./mobile. prefix or /i/web/status/),
// the id digits only. A query string or fragment after it is allowed.
function isPostAddress(value: string): boolean {
  const match =
    /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/|[A-Za-z0-9_]+\/status\/)(\d+)(?:[?#].*)?$/.exec(
      value,
    );
  return match !== null && match[1].length > 0;
}

let raw: Buffer;
try {
  raw = readFileSync(POSTS_PATH);
} catch (err) {
  fail(`could not read ${POSTS_PATH}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!.toString('utf8'));
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (
  typeof parsed !== 'object' ||
  parsed === null ||
  !Array.isArray((parsed as { posts?: unknown }).posts)
) {
  fail('POSTS.json must be the list form {"posts": [...]}');
}

const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, found ${posts.length}`);
}

for (const post of posts) {
  // The placeholder the kit ships passes through untouched: it is replaced
  // with real post addresses before the entry is submitted.
  if (post === 'https://x.com/<handle>/status/<id>') continue;
  if (typeof post !== 'string' || !isPostAddress(post)) {
    fail(`not a post address: ${JSON.stringify(post)}`);
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(OUTPUT_PATH, raw!);
