import { onCleanup, onMount } from "solid-js";

import { finishSongTimeline, sampleSongTimeline, startSongTimeline } from "~/lib/analytics/recorder";
import { useGame } from "~/lib/game/game";
import type { Voice } from "~/lib/ultrastar/voice";
import { roundStore, type Score } from "~/stores/round";

interface SampleState {
  t: number;
  throughBeat: number;
  scores: Score[];
  voices: (Voice | undefined)[];
}

let readSampleState: (() => SampleState | undefined) | undefined;

function currentSampleState(game: ReturnType<typeof useGame>): SampleState | undefined {
  const song = roundStore.settings()?.songs[0];
  if (!song) return undefined;
  return {
    t: game.ms(),
    throughBeat: Math.floor(game.beat()) - 1,
    scores: game.scores(),
    voices: song.players.map((player) => (player ? song.song.voices[player.voice] : undefined)),
  };
}

/** Records each player's score and the perfect score while the song plays. */
export default function ScoreTimelineSampler() {
  const game = useGame();

  const sample = (force = false) => {
    const state = currentSampleState(game);
    if (!state) return;
    sampleSongTimeline({ ...state, force });
  };

  onMount(() => {
    startSongTimeline();
    readSampleState = () => currentSampleState(game);
    sample(true);
    const timer = setInterval(() => {
      if (game.playing() || game.finishing?.()) sample();
    }, 250);
    onCleanup(() => {
      clearInterval(timer);
      if (readSampleState) readSampleState = undefined;
    });
  });

  return null;
}

/** Take a last sample and keep this song's lines for the results screen. */
export function captureFinishedSongTimeline() {
  const state = readSampleState?.();
  if (!state) {
    finishSongTimeline({ t: 0, throughBeat: Number.MAX_SAFE_INTEGER, scores: [], voices: [] });
    return;
  }
  finishSongTimeline(state);
}
