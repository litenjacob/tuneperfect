import { useQuery } from "@tanstack/solid-query";
import { createFileRoute } from "@tanstack/solid-router";
import { createSignal, For, Show } from "solid-js";

import PageHeader from "~/components/page-header";
import ScoreChart from "~/components/score-chart";
import Button from "~/components/ui/button";
import { t } from "~/lib/i18n";
import { client } from "~/lib/orpc";

export const Route = createFileRoute("/_auth/analytics")({
  component: AnalyticsComponent,
});

function AnalyticsComponent() {
  const [tab, setTab] = createSignal<"history" | "artists">("history");
  const [selectedId, setSelectedId] = createSignal<string>();

  const performances = useQuery(() => client.analytics.listMyPerformances.queryOptions());
  const artists = useQuery(() => client.analytics.getMyArtistAverages.queryOptions());
  const detail = useQuery(() => ({
    ...client.analytics.getMyPerformance.queryOptions({ input: { id: selectedId() ?? "" } }),
    enabled: !!selectedId(),
  }));

  return (
    <main class="mx-auto flex w-full max-w-md grow flex-col px-6 pt-4 pb-8">
      <Show
        when={selectedId()}
        fallback={
          <>
            <PageHeader title={t("analytics.title")} subtitle={t("analytics.subtitle")} />
            <div class="mb-4 flex gap-2">
              <Button intent={tab() === "history" ? "gradient" : "primary"} onClick={() => setTab("history")}>
                {t("analytics.history")}
              </Button>
              <Button intent={tab() === "artists" ? "gradient" : "primary"} onClick={() => setTab("artists")}>
                {t("analytics.artists")}
              </Button>
            </div>

            <Show when={tab() === "history"}>
              <Show
                when={(performances.data?.length ?? 0) > 0}
                fallback={<p class="text-white/60">{t("analytics.empty")}</p>}
              >
                <div class="flex flex-col gap-2">
                  <For each={performances.data}>
                    {(performance) => (
                      <button
                        type="button"
                        class="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3 text-left"
                        onClick={() => setSelectedId(performance.id)}
                      >
                        <span>
                          <span class="block font-bold">{performance.songTitle}</span>
                          <span class="text-sm text-white/55">
                            {performance.songArtist} · {new Date(performance.playedAt).toLocaleString()}
                          </span>
                        </span>
                        <span class="text-xl font-black tabular-nums">{performance.score.toLocaleString()}</span>
                      </button>
                    )}
                  </For>
                </div>
              </Show>
            </Show>

            <Show when={tab() === "artists"}>
              <p class="mb-3 text-sm text-white/55">{t("analytics.artistHint")}</p>
              <Show
                when={(artists.data?.length ?? 0) > 0}
                fallback={<p class="text-white/60">{t("analytics.empty")}</p>}
              >
                <div class="flex flex-col gap-2">
                  <For each={artists.data}>
                    {(artist) => (
                      <div class="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3">
                        <span>
                          <span class="block font-bold">{artist.artist}</span>
                          <span class="text-sm text-white/55">
                            {t("analytics.songCount", { count: artist.songCount })}
                          </span>
                        </span>
                        <span class="flex items-center gap-2">
                          <Show when={artist.badge}>
                            <span
                              class="rounded-full px-2 py-0.5 text-xs font-bold"
                              classList={{
                                "bg-amber-300 text-black": artist.badge === "golden",
                                "bg-slate-100 text-slate-900": artist.badge === "platinum",
                              }}
                            >
                              {artist.badge === "platinum" ? t("analytics.platinum") : t("analytics.golden")}
                            </span>
                          </Show>
                          <span class="text-xl font-black tabular-nums">{artist.average.toLocaleString()}</span>
                        </span>
                      </div>
                    )}
                  </For>
                </div>
              </Show>
            </Show>
          </>
        }
      >
        <PageHeader title={detail.data?.songTitle ?? t("analytics.title")} />
        <Show when={detail.data} fallback={<p class="text-white/60">{t("analytics.loading")}</p>}>
          {(performance) => (
            <div class="flex flex-col gap-5">
              <button type="button" class="self-start text-sm text-white/60" onClick={() => setSelectedId(undefined)}>
                {t("analytics.back")}
              </button>
              <div>
                <p class="text-white/60">
                  {performance().songArtist} · {new Date(performance().playedAt).toLocaleString()}
                </p>
                <p class="text-4xl font-black tabular-nums">{performance().score.toLocaleString()}</p>
              </div>
              <Show
                when={performance().timeline.length > 1}
                fallback={<p class="text-white/60">{t("analytics.noTimeline")}</p>}
              >
                <section>
                  <h2 class="mb-2 font-bold">{t("analytics.scoreOverTime")}</h2>
                  <ScoreChart points={performance().timeline} scoreLabel={t("analytics.yourScore")} />
                </section>
                <section>
                  <h2 class="mb-2 font-bold">{t("analytics.perfectVsActual")}</h2>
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
      </Show>
    </main>
  );
}
