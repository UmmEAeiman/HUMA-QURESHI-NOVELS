// Reading order for a novel's episodes: episode 1 first, then 2, 3, ...
//
// Episodes must NOT be ordered by Sanity _createdAt: documents are often
// created out of sequence (Rooh-e-Tilismat was created 03, 10, 05, 04, ...),
// which put the cards on the novel page in scrambled order. The episode
// number lives in the slug (episode-no-01, part-02, ...), so sort by that.
// Slugs without a number ("last-episode", "second-last-part") go at the end.

type EpisodeLike = {
  episodeslug?: { current?: string } | string | null;
  episodeSlug?: string | null;
  episodereleasedate?: string | null;
  _createdAt?: string | null;
};

function slugOf(episode: EpisodeLike): string {
  if (typeof episode.episodeSlug === "string") return episode.episodeSlug;
  if (typeof episode.episodeslug === "string") return episode.episodeslug;
  return episode.episodeslug?.current || "";
}

// [main number, sub number] — sub number separates e.g.
// episode-no-25-part-1 from episode-no-25-part-2.
function orderKey(slug: string): [number, number] {
  const numbers = (slug.match(/\d+/g) || []).map(Number);
  if (numbers.length > 0) return [numbers[0], numbers[1] ?? 0];
  if (slug.includes("second-last")) return [Number.MAX_SAFE_INTEGER - 1, 0];
  return [Number.MAX_SAFE_INTEGER, 0]; // "last-episode" and anything unnumbered
}

function timeOf(value?: string | null): number {
  const t = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
}

export function sortEpisodesInReadingOrder<T extends EpisodeLike>(episodes: T[]): T[] {
  return [...episodes].sort((a, b) => {
    const [aMain, aSub] = orderKey(slugOf(a));
    const [bMain, bSub] = orderKey(slugOf(b));
    if (aMain !== bMain) return aMain - bMain;
    if (aSub !== bSub) return aSub - bSub;
    // Same number twice (duplicate slugs): earlier release first,
    // undated copies last, then creation time.
    const byDate = timeOf(a.episodereleasedate) - timeOf(b.episodereleasedate);
    if (byDate !== 0) return byDate;
    return timeOf(a._createdAt) - timeOf(b._createdAt);
  });
}
