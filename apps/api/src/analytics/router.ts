import { os } from "@orpc/server";
import * as v from "valibot";

import { requireUser } from "../auth/middleware";
import { base } from "../base";
import { requireLobby } from "../lobby/middleware";
import { lobbyService } from "../lobby/service";
import { difficultySchema, timelinePointSchema } from "./models";
import { analyticsService } from "./service";

export const analyticsRouter = os.prefix("/analytics").router({
  recordPerformance: base
    .use(requireLobby)
    .input(
      v.object({
        userId: v.string(),
        songHash: v.pipe(v.string(), v.nonEmpty(), v.maxLength(256)),
        songTitle: v.pipe(v.string(), v.nonEmpty(), v.maxLength(500)),
        songArtist: v.pipe(v.string(), v.maxLength(500)),
        score: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(100_000)),
        difficulty: v.fallback(difficultySchema, "easy"),
        playedAt: v.optional(
          v.pipe(
            v.string(),
            v.check((value) => !Number.isNaN(Date.parse(value)), "Invalid date"),
          ),
        ),
        timeline: v.pipe(v.array(timelinePointSchema), v.maxLength(2_000)),
      }),
    )
    .errors({
      NOT_FOUND: { status: 404 },
      UNAUTHORIZED: { status: 401 },
    })
    .handler(async ({ context, input, errors }) => {
      const lobby = await lobbyService.getLobbyById(context.payload.sub);

      if (!lobby) {
        throw errors.NOT_FOUND({ message: "Lobby not found" });
      }

      const user = lobby.users.find((entry) => entry.id === input.userId);
      if (!user) {
        throw errors.UNAUTHORIZED({ message: "User not in lobby" });
      }

      return await analyticsService.recordPerformance({
        userId: user.id,
        songHash: input.songHash,
        songTitle: input.songTitle,
        songArtist: input.songArtist.trim() || "Unknown",
        score: input.score,
        difficulty: input.difficulty,
        playedAt: input.playedAt ? new Date(input.playedAt) : undefined,
        timeline: input.timeline,
      });
    }),

  listMyPerformances: base.use(requireUser).handler(async ({ context }) => {
    return await analyticsService.listPerformances(context.payload.sub);
  }),

  getMyPerformance: base
    .use(requireUser)
    .input(v.object({ id: v.pipe(v.string(), v.uuid()) }))
    .errors({ NOT_FOUND: { status: 404 } })
    .handler(async ({ context, input, errors }) => {
      const performance = await analyticsService.getPerformance(context.payload.sub, input.id);
      if (!performance) throw errors.NOT_FOUND({ message: "Performance not found" });
      return performance;
    }),

  getMyArtistAverages: base.use(requireUser).handler(async ({ context }) => {
    return await analyticsService.getArtistAverages(context.payload.sub);
  }),
});
