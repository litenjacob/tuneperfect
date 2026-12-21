export const GOLDEN_AVERAGE = 75_000;
export const PLATINUM_AVERAGE = 85_000;

export type ArtistBadge = "golden" | "platinum";

export interface PerformanceScore {
  songHash: string;
  songArtist: string;
  score: number;
}

export interface ArtistAverage {
  artist: string;
  songCount: number;
  average: number;
  badge: ArtistBadge | null;
}

/** Platinum at 85000, golden when the average is larger than 75000. */
export function badgeForAverage(average: number): ArtistBadge | null {
  if (average >= PLATINUM_AVERAGE) return "platinum";
  if (average > GOLDEN_AVERAGE) return "golden";
  return null;
}

/**
 * Average of the player's best score on each song they have sung by that artist.
 * Songs they have never sung are left out, so the badge tracks how well they sing
 * the artist's songs rather than how large the library is.
 */
export function artistAverages(performances: PerformanceScore[]): ArtistAverage[] {
  const bestByArtist = new Map<string, Map<string, number>>();

  for (const performance of performances) {
    const artist = performance.songArtist.trim() || "Unknown";
    let songs = bestByArtist.get(artist);
    if (!songs) {
      songs = new Map();
      bestByArtist.set(artist, songs);
    }
    const previous = songs.get(performance.songHash) ?? 0;
    if (performance.score > previous) songs.set(performance.songHash, performance.score);
  }

  return [...bestByArtist.entries()]
    .map(([artist, songs]) => {
      const scores = [...songs.values()];
      const songCount = scores.length;
      const average = songCount === 0 ? 0 : Math.round(scores.reduce((sum, score) => sum + score, 0) / songCount);
      return { artist, songCount, average, badge: badgeForAverage(average) };
    })
    .toSorted((a, b) => b.average - a.average || a.artist.localeCompare(b.artist));
}
