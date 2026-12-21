import type { Voice } from "~/lib/ultrastar/voice";
import type { Score } from "~/stores/round";

import { compactTimeline, samplePoint, type TimelinePoint } from "./timeline";

const SAMPLE_MS = 250;

let current: TimelinePoint[][] = [];
let lastSampleAt = -SAMPLE_MS;
let finished: TimelinePoint[][][] = [];

export function resetRoundTimelines() {
  current = [];
  finished = [];
  lastSampleAt = -SAMPLE_MS;
}

export function startSongTimeline() {
  current = [];
  lastSampleAt = -SAMPLE_MS;
}

export function sampleSongTimeline(options: {
  t: number;
  throughBeat: number;
  scores: Score[];
  voices: (Voice | undefined)[];
  force?: boolean;
}) {
  if (!options.force && options.t - lastSampleAt < SAMPLE_MS) return;
  lastSampleAt = options.t;

  options.voices.forEach((voice, index) => {
    if (!voice) return;
    const line = current[index] ?? [];
    line.push(
      samplePoint({
        t: options.t,
        score: options.scores[index],
        voice,
        throughBeat: options.throughBeat,
      }),
    );
    current[index] = line;
  });
}

export function finishSongTimeline(options: {
  t: number;
  throughBeat: number;
  scores: Score[];
  voices: (Voice | undefined)[];
}) {
  sampleSongTimeline({ ...options, force: true });
  finished.push(current.map((line) => compactTimeline(line)));
  current = [];
  lastSampleAt = -SAMPLE_MS;
}

export function timelineForResult(resultIndex: number, playerIndex: number): TimelinePoint[] {
  return finished[resultIndex]?.[playerIndex] ?? [];
}
