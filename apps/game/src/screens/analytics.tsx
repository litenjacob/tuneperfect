import { useNavigate } from "@tanstack/solid-router";
import { createMemo, createSignal, For, Show } from "solid-js";

import ScoreChart from "~/components/analytics/score-chart";
import KeyHints from "~/components/key-hints";
import Layout from "~/components/layout";
import TitleBar from "~/components/title-bar";
import { t } from "~/lib/i18n";
import { analyticsStore, type StoredPerformance } from "~/stores/analytics";
import { localStore } from "~/stores/local";

type Tab = "history" | "artists";

function formatDate(playedAt: number) {
  return new Date(playedAt).toLocaleString();
}

function badgeLabel(badge: "golden" | "platinum" | null) {
  if (badge === "platinum") return t("analytics.platinum");
  if (badge === "golden") return t("analytics.golden");
  return null;
}

export default function AnalyticsScreen() {
  const navigate = useNavigate();
  const players = createMemo(() => {
    const fromHistory = analyticsStore.players();
    const known = new Map(fromHistory.map((player) => [player.id, player.name]));
    for (const player of localStore.players()) {
      if (!known.has(player.id)) known.set(player.id, player.username);
    }
    return [...known.entries()].map(([id, name]) => ({ id, name }));
  });

  const [playerId, setPlayerId] = createSignal<string>();
  const [tab, setTab] = createSignal<Tab>("history");
  const [selected, setSelected] = createSignal<StoredPerformance>();

  const activePlayerId = () => playerId() ?? players()[0]?.id;
  const history = createMemo(() => {
    const id = activePlayerId();
    return id ? analyticsStore.performancesFor(id) : [];
  });
  const artists = createMemo(() => {
    const id = activePlayerId();
    return id ? analyticsStore.artistAveragesFor(id) : [];
  });

  return (
    <Layout
      header={
        <TitleBar
          title={selected() ? selected()!.songTitle : t("analytics.title")}
          onBack={() => {
            if (selected()) {
              setSelected(undefined);
              return;
            }
            navigate({ to: "/home" });
          }}
        />
      }
      footer={<KeyHints hints={["back"]} />}
    >
      <Show
        when={selected()}
        fallback={
          <div class="flex h-full min-h-0 flex-col gap-4">
            <Show when={players().length > 0} fallback={<p class="text-lg text-white/70">{t("analytics.empty")}</p>}>
              <div class="flex flex-wrap gap-2">
                <For each={players()}>
                  {(player) => (
                    <button
                      type="button"
                      class="rounded-full px-4 py-2 text-base font-bold"
                      classList={{
                        "bg-white text-slate-900": activePlayerId() === player.id,
                        "bg-white/10 text-white": activePlayerId() !== player.id,
                      }}
                      onClick={() => {
                        setPlayerId(player.id);
                        setSelected(undefined);
                      }}
                    >
                      {player.name}
                    </button>
                  )}
                </For>
              </div>

              <div class="flex gap-2">
                <button
                  type="button"
                  class="rounded-full px-4 py-2 text-base font-bold"
                  classList={{ "bg-white text-slate-900": tab() === "history", "bg-white/10": tab() !== "history" }}
                  onClick={() => setTab("history")}
                >
                  {t("analytics.history")}
                </button>
                <button
                  type="button"
                  class="rounded-full px-4 py-2 text-base font-bold"
                  classList={{ "bg-white text-slate-900": tab() === "artists", "bg-white/10": tab() !== "artists" }}
                  onClick={() => setTab("artists")}
                >
                  {t("analytics.artists")}
                </button>
              </div>

              <Show when={tab() === "history"}>
                <Show when={history().length > 0} fallback={<p class="text-white/70">{t("analytics.noSongs")}</p>}>
                  <div class="flex min-h-0 flex-col gap-2 overflow-y-auto pr-2">
                    <For each={history()}>
                      {(performance) => (
                        <button
                          type="button"
                          class="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3 text-left hover:bg-white/12"
                          onClick={() => setSelected(performance)}
                        >
                          <span>
                            <span class="block text-lg font-bold">{performance.songTitle}</span>
                            <span class="text-sm text-white/60">
                              {performance.songArtist} · {formatDate(performance.playedAt)}
                            </span>
                          </span>
                          <span class="text-2xl font-black tabular-nums">{performance.score.toLocaleString()}</span>
                        </button>
                      )}
                    </For>
                  </div>
                </Show>
              </Show>

              <Show when={tab() === "artists"}>
                <p class="text-sm text-white/60">{t("analytics.artistHint")}</p>
                <Show when={artists().length > 0} fallback={<p class="text-white/70">{t("analytics.noSongs")}</p>}>
                  <div class="flex min-h-0 flex-col gap-2 overflow-y-auto pr-2">
                    <For each={artists()}>
                      {(artist) => (
                        <div class="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3">
                          <span>
                            <span class="block text-lg font-bold">{artist.artist}</span>
                            <span class="text-sm text-white/60">
                              {t("analytics.songCount", { count: artist.songCount })}
                            </span>
                          </span>
                          <span class="flex items-center gap-3">
                            <Show when={badgeLabel(artist.badge)}>
                              {(label) => (
                                <span
                                  class="rounded-full px-3 py-1 text-sm font-bold"
                                  classList={{
                                    "bg-amber-300 text-black": artist.badge === "golden",
                                    "bg-slate-100 text-slate-900": artist.badge === "platinum",
                                  }}
                                >
                                  {label()}
                                </span>
                              )}
                            </Show>
                            <span class="text-2xl font-black tabular-nums">{artist.average.toLocaleString()}</span>
                          </span>
                        </div>
                      )}
                    </For>
                  </div>
                </Show>
              </Show>
            </Show>
          </div>
        }
      >
        {(performance) => (
          <div class="flex h-full min-h-0 flex-col gap-4 overflow-y-auto">
            <div>
              <p class="text-white/70">
                {performance().songArtist} · {formatDate(performance().playedAt)}
              </p>
              <p class="text-4xl font-black tabular-nums">{performance().score.toLocaleString()}</p>
            </div>
            <Show
              when={performance().timeline.length > 1}
              fallback={<p class="text-white/70">{t("analytics.noTimeline")}</p>}
            >
              <section>
                <h2 class="mb-1 text-xl font-bold">{t("analytics.scoreOverTime")}</h2>
                <ScoreChart points={performance().timeline} scoreLabel={t("analytics.yourScore")} />
              </section>
              <section>
                <h2 class="mb-1 text-xl font-bold">{t("analytics.perfectVsActual")}</h2>
                <ScoreChart
                  points={performance().timeline}
                  showPerfect
                  scoreLabel={t("analytics.yourScore")}
                  perfectLabel={t("analytics.perfectScore")}
                />
              </section>
            </Show>
          </div>
        )}
      </Show>
    </Layout>
  );
}
