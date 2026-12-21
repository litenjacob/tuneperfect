import type { Voice } from "~/lib/ultrastar/voice";
import { getMaxScore, getNoteScore, getRelativeScore, MAX_POSSIBLE_SCORE } from "~/lib/utils/score";
import type { Score } from "~/stores/round";

import { isGolden } from "../ultrastar/note";

export interface TimelinePoint {
  /** Milliseconds from the start of the song. */
  t: number;
  /** Points earned so far, on the 0–100000 scale. */
  score: number;
  /** Points a perfect singer would have at this moment, on the same scale. */
  perfect: number;
}

const EMPTY_SCORE: Score = { normal: 0, golden: 0, bonus: 0 };

/** Raw points a perfect performance has earned once every beat up to `throughBeat` is scored. */
export function getPerfectScoreThroughBeat(voice: Voice, throughBeat: number): Score {
  const score: Score = { normal: 0, golden: 0, bonus: 0 };

  for (const phrase of voice.phrases) {
    let phraseBeats = 0;
    let phraseComplete = true;

    for (const note of phrase.notes) {
      if (note.type === "Freestyle") continue;

      const noteScore = getNoteScore(note);
      for (let i = 0; i < note.length; i++) {
        const beat = note.startBeat + i;
        if (beat > throughBeat) {
          phraseComplete = false;
          continue;
        }
        phraseBeats++;
        score[isGolden(note) ? "golden" : "normal"] += noteScore;
      }
    }

    // A perfect phrase is fully correct, so it earns the phrase bonus (one point per scored beat).
    if (phraseComplete && phraseBeats > 0) score.bonus += phraseBeats;
  }

  return score;
}

export function relativeTotal(score: Score, voice: Voice): number {
  const relative = getRelativeScore(score, getMaxScore(voice));
  return Math.floor(relative.normal + relative.golden + relative.bonus);
}

export function perfectTotalThroughBeat(voice: Voice, throughBeat: number): number {
  return relativeTotal(getPerfectScoreThroughBeat(voice, throughBeat), voice);
}

export function samplePoint(options: {
  t: number;
  score: Score | undefined;
  voice: Voice;
  throughBeat: number;
}): TimelinePoint {
  return {
    t: Math.max(0, Math.round(options.t)),
    score: relativeTotal(options.score ?? EMPTY_SCORE, options.voice),
    perfect: perfectTotalThroughBeat(options.voice, options.throughBeat),
  };
}

/** Keep the stored line small enough to persist, without dropping the start or the end. */
export function compactTimeline(points: TimelinePoint[], maxPoints = 800): TimelinePoint[] {
  if (points.length <= maxPoints) return points;
  const compacted: TimelinePoint[] = [];
  const last = points.length - 1;
  for (let i = 0; i < maxPoints; i++) {
    const index = Math.round((i * last) / (maxPoints - 1));
    const point = points[index];
    if (point && compacted.at(-1) !== point) compacted.push(point);
  }
  return compacted;
}

export { MAX_POSSIBLE_SCORE };
