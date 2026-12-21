import * as v from "valibot";

import { artistAverages } from "~/lib/analytics/averages";
import type { TimelinePoint } from "~/lib/analytics/timeline";

import { createPersistentStore } from "../lib/utils/store";

const timelinePointSchema = v.object({
  t: v.number(),
  score: v.number(),
  perfect: v.number(),
});

const performanceSchema = v.object({
  id: v.string(),
  playerId: v.string(),
  playerName: v.string(),
  songHash: v.string(),
  songTitle: v.string(),
  songArtist: v.string(),
  score: v.number(),
  difficulty: v.picklist(["easy", "medium", "hard"]),
  playedAt: v.number(),
  timeline: v.array(timelinePointSchema),
});

const analyticsSchema = v.object({
  version: v.literal("1.0.0"),
  performances: v.array(performanceSchema),
});

export type StoredPerformance = v.InferOutput<typeof performanceSchema>;
type AnalyticsStore = v.InferOutput<typeof analyticsSchema>;

const defaults: AnalyticsStore = {
  version: "1.0.0",
  performances: [],
};

const store = createPersistentStore({
  filename: "analytics.json",
  schema: analyticsSchema,
  defaults,
});

export const analyticsSettings = store.settings;
export const initializeAnalytics = store.initialize;

const MAX_PERFORMANCES = 2_000;

function createAnalyticsStore() {
  const addPerformance = (performance: Omit<StoredPerformance, "id"> & { id?: string }) => {
    const entry: StoredPerformance = {
      ...performance,
      id: performance.id ?? crypto.randomUUID(),
      songArtist: performance.songArtist.trim() || "Unknown",
    };

    store.updateSettings("performances", (prev) => {
      const next = [entry, ...prev];
      return next.length > MAX_PERFORMANCES ? next.slice(0, MAX_PERFORMANCES) : next;
    });

    return entry;
  };

  const performancesFor = (playerId: string) =>
    analyticsSettings().performances.filter((performance) => performance.playerId === playerId);

  const players = () => {
    const seen = new Map<string, string>();
    for (const performance of analyticsSettings().performances) {
      if (!seen.has(performance.playerId)) seen.set(performance.playerId, performance.playerName);
    }
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  };

  const getPerformance = (id: string) => analyticsSettings().performances.find((performance) => performance.id === id);

  return {
    performances: () => analyticsSettings().performances,
    performancesFor,
    players,
    getPerformance,
    addPerformance,
    artistAveragesFor: (playerId: string) => artistAverages(performancesFor(playerId)),
  };
}

export const analyticsStore = createAnalyticsStore();

export type { TimelinePoint };
