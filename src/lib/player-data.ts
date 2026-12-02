import { unstable_cache, revalidateTag, revalidatePath } from 'next/cache';
import { connectMongo } from './connect-db';
import type { PlayerDocument } from './leaderboard';

/**
 * A player's record (their scores are most of it, a few hundred KB) for the profile and
 * level summary pages, cached on the server for CACHE_SECONDS rather than read from
 * MongoDB on every view.
 *
 * Cleared sooner when something changes it:
 *   - the player's own cache: when they show or hide their scores (or an admin does), and
 *     when their "refresh my scores" finishes (clearPlayerCache)
 *   - everyone's: every night, by /api/update-leaderboard (PLAYERS_TAG)
 * Anything else (the scrapers' other writes) shows up within CACHE_SECONDS. Server only.
 *
 * The profile and level summary pages are kept as finished pages too (app/user/[id]), so
 * clearing a player here also throws those away, and they're rebuilt on the next visit.
 * Anything that changes what a profile shows (their scores, bio, favorites, claimed or not)
 * calls clearPlayerCache, or clearProfileByUserId when all it has is the account's id.
 */

export const PLAYERS_TAG = 'players';
const CACHE_SECONDS = 5 * 60;
const tagFor = (webId: number) => `player-${webId}`;

/** The cache tags of one player's data, for other caches built from it (the level summary's results). */
export const playerCacheTags = (webId: number) => [PLAYERS_TAG, tagFor(webId)];

export function getPlayerByWebId(webId: number): Promise<PlayerDocument | null> {
  return unstable_cache(
    async () => {
      const client = await connectMongo();
      const doc = await client.db('maimai').collection('players').findOne({ web_id: webId });
      // plain JSON, which is what the cache keeps (dates come back as text)
      return doc ? (JSON.parse(JSON.stringify(doc)) as PlayerDocument) : null;
    },
    ['player', String(webId)],
    { revalidate: CACHE_SECONDS, tags: [PLAYERS_TAG, tagFor(webId)] },
  )();
}

// { expire: 0 } rather than 'max': 'max' only marks it stale, so the very next view would
// still get the old copy (while a new one is fetched behind it). this drops it outright

/** Drops one player's cached record and their saved profile page, so the next view is fresh. */
export function clearPlayerCache(webId: number | null | undefined) {
  if (webId == null) return;
  revalidateTag(tagFor(webId), { expire: 0 });
  revalidatePath(`/user/${webId}`);
  revalidatePath(`/user/${webId}/levels`);
}

/** The same, from the account's id (accounts._id is the player's user_id), for the account routes. */
export async function clearProfileByUserId(userId: string | number | null | undefined) {
  if (userId == null) return;
  const client = await connectMongo();
  const player = await client.db('maimai').collection('players')
    .findOne({ user_id: { $in: [String(userId), Number(userId)] } } as object, { projection: { web_id: 1 } });
  clearPlayerCache(player?.web_id as number | undefined);
}

/** Drops every player's cached record and every saved profile page. */
export function clearAllPlayersCache() {
  revalidateTag(PLAYERS_TAG, { expire: 0 });
  revalidatePath('/user/[id]', 'page');
  revalidatePath('/user/[id]/levels', 'page');
}
