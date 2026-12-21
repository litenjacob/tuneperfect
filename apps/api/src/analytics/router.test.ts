import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";

import { call } from "@orpc/server";

import { authedContext, expectORPCError, lobbyContext, makeUser } from "../../test/helpers";
import { lobbyService } from "../lobby/service";
import { analyticsRouter } from "./router";
import { analyticsService } from "./service";

const LOBBY_ID = "ABCD2345";

afterEach(() => {
  mock.restore();
});

function stubLobbyWith(user: ReturnType<typeof makeUser>) {
  spyOn(lobbyService, "getLobbyById").mockResolvedValue({
    id: LOBBY_ID,
    users: [user],
  } as unknown as Awaited<ReturnType<typeof lobbyService.getLobbyById>>);
}

const timeline = [
  { t: 0, score: 0, perfect: 0 },
  { t: 1000, score: 1200, perfect: 4000 },
];

describe("recordPerformance", () => {
  it("stores a performance for a user in the lobby", async () => {
    const user = makeUser();
    stubLobbyWith(user);
    const recordSpy = spyOn(analyticsService, "recordPerformance").mockResolvedValue({ id: "perf-1" });

    await call(
      analyticsRouter.recordPerformance,
      {
        userId: user.id,
        songHash: "song-hash-1",
        songTitle: "Song",
        songArtist: "Artist",
        score: 82_000,
        difficulty: "easy",
        timeline,
      },
      { context: await lobbyContext(LOBBY_ID) },
    );

    expect(recordSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
        songHash: "song-hash-1",
        score: 82_000,
        timeline,
      }),
    );
  });

  it("rejects a user who is not in the lobby", async () => {
    const user = makeUser();
    stubLobbyWith(user);

    await expectORPCError(
      call(
        analyticsRouter.recordPerformance,
        {
          userId: "00000000-0000-4000-8000-999999999999",
          songHash: "song-hash-1",
          songTitle: "Song",
          songArtist: "Artist",
          score: 1000,
          difficulty: "easy",
          timeline,
        },
        { context: await lobbyContext(LOBBY_ID) },
      ),
      "UNAUTHORIZED",
    );
  });
});

describe("listMyPerformances", () => {
  it("lists the signed-in user's performances", async () => {
    const user = makeUser();
    const listSpy = spyOn(analyticsService, "listPerformances").mockResolvedValue([]);

    await call(analyticsRouter.listMyPerformances, {}, { context: await authedContext(user) });

    expect(listSpy).toHaveBeenCalledWith(user.id);
  });
});
