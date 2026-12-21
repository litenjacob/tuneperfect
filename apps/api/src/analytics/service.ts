import { and, desc, eq } from "drizzle-orm";

import { db } from "../lib/db";
import { performances } from "../lib/db/schema";
import { artistAverages } from "./averages";

export interface TimelinePoint {
  t: number;
  score: number;
  perfect: number;
}

export interface RecordPerformanceInput {
  userId: string;
  songHash: string;
  songTitle: string;
  songArtist: string;
  score: number;
  difficulty: "easy" | "medium" | "hard";
  playedAt?: Date;
  timeline: TimelinePoint[];
}

const listColumns = {
  id: performances.id,
  songHash: performances.songHash,
  songTitle: performances.songTitle,
  songArtist: performances.songArtist,
  score: performances.score,
  difficulty: performances.difficulty,
  playedAt: performances.playedAt,
};

export class AnalyticsService {
  async recordPerformance(input: RecordPerformanceInput) {
    const [row] = await db
      .insert(performances)
      .values({
        userId: input.userId,
        songHash: input.songHash,
        songTitle: input.songTitle,
        songArtist: input.songArtist,
        score: input.score,
        difficulty: input.difficulty,
        playedAt: input.playedAt ?? new Date(),
        timeline: input.timeline,
      })
      .returning({ id: performances.id });

    return row;
  }

  async listPerformances(userId: string) {
    return await db
      .select(listColumns)
      .from(performances)
      .where(eq(performances.userId, userId))
      .orderBy(desc(performances.playedAt));
  }

  async getPerformance(userId: string, id: string) {
    const [row] = await db
      .select()
      .from(performances)
      .where(and(eq(performances.userId, userId), eq(performances.id, id)))
      .limit(1);

    return row ?? null;
  }

  async getArtistAverages(userId: string) {
    const rows = await db
      .select({
        songHash: performances.songHash,
        songArtist: performances.songArtist,
        score: performances.score,
      })
      .from(performances)
      .where(eq(performances.userId, userId));

    return artistAverages(rows);
  }
}

export const analyticsService = new AnalyticsService();
