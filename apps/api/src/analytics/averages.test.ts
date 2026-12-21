import { describe, expect, it } from "bun:test";

import { artistAverages, badgeForAverage } from "./averages";

describe("badgeForAverage", () => {
  it("awards no badge at or below 75000", () => {
    expect(badgeForAverage(75_000)).toBeNull();
    expect(badgeForAverage(74_999)).toBeNull();
  });

  it("awards golden above 75000 and below 85000", () => {
    expect(badgeForAverage(75_001)).toBe("golden");
    expect(badgeForAverage(84_999)).toBe("golden");
  });

  it("awards platinum at 85000 and above", () => {
    expect(badgeForAverage(85_000)).toBe("platinum");
    expect(badgeForAverage(100_000)).toBe("platinum");
  });
});

describe("artistAverages", () => {
  it("averages the best score on each song of an artist", () => {
    const averages = artistAverages([
      { songHash: "a1", songArtist: "Artist A", score: 60_000 },
      { songHash: "a1", songArtist: "Artist A", score: 80_000 },
      { songHash: "a2", songArtist: "Artist A", score: 90_000 },
      { songHash: "b1", songArtist: "Artist B", score: 70_000 },
    ]);

    expect(averages).toEqual([
      { artist: "Artist A", songCount: 2, average: 85_000, badge: "platinum" },
      { artist: "Artist B", songCount: 1, average: 70_000, badge: null },
    ]);
  });
});
