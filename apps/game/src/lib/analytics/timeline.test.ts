import { describe, expect, it } from "vitest";

import type { Note } from "~/lib/native/types.gen";
import type { Voice } from "~/lib/ultrastar/voice";

import { getMaxScore } from "../utils/score";
import { artistAverages, badgeForAverage } from "./averages";
import { compactTimeline, getPerfectScoreThroughBeat, perfectTotalThroughBeat, relativeTotal } from "./timeline";

function makeNote(partial: Partial<Note> & Pick<Note, "type" | "length" | "startBeat">): Note {
  return {
    type: partial.type,
    startBeat: partial.startBeat,
    length: partial.length,
    text: partial.text ?? "",
    txtPitch: partial.txtPitch ?? 0,
    midiNote: partial.midiNote ?? 0,
  };
}

const voice: Voice = {
  phrases: [
    {
      disappearBeat: 4,
      notes: [
        makeNote({ type: "Normal", startBeat: 0, length: 2 }),
        makeNote({ type: "Golden", startBeat: 2, length: 2 }),
      ],
    },
  ],
};

describe("perfect score timeline", () => {
  it("is empty before any beat has finished", () => {
    expect(getPerfectScoreThroughBeat(voice, -1)).toEqual({ normal: 0, golden: 0, bonus: 0 });
  });

  it("matches the song maximum once every beat is scored", () => {
    expect(getPerfectScoreThroughBeat(voice, 3)).toEqual(getMaxScore(voice));
    expect(perfectTotalThroughBeat(voice, 3)).toBe(100_000);
    expect(relativeTotal(getMaxScore(voice), voice)).toBe(100_000);
  });

  it("only counts beats that have already been sung", () => {
    const halfway = getPerfectScoreThroughBeat(voice, 1);
    expect(halfway.normal).toBe(20);
    expect(halfway.golden).toBe(0);
    expect(halfway.bonus).toBe(0);
    expect(perfectTotalThroughBeat(voice, 1)).toBeLessThan(100_000);
  });
});

describe("compactTimeline", () => {
  it("keeps the first and last points", () => {
    const points = Array.from({ length: 20 }, (_, i) => ({ t: i * 100, score: i, perfect: i * 2 }));
    const compacted = compactTimeline(points, 5);
    expect(compacted[0]).toEqual(points[0]);
    expect(compacted.at(-1)).toEqual(points.at(-1));
    expect(compacted.length).toBeLessThanOrEqual(5);
  });
});

describe("artist averages", () => {
  it("uses the best score on each song", () => {
    expect(badgeForAverage(75_000)).toBeNull();
    expect(badgeForAverage(75_001)).toBe("golden");
    expect(badgeForAverage(85_000)).toBe("platinum");

    const averages = artistAverages([
      { songHash: "one", songArtist: "Nova", score: 70_000 },
      { songHash: "one", songArtist: "Nova", score: 80_000 },
      { songHash: "two", songArtist: "Nova", score: 92_000 },
    ]);
    expect(averages[0]).toEqual({ artist: "Nova", songCount: 2, average: 86_000, badge: "platinum" });
  });
});
