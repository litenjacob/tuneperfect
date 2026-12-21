import { createMemo, For, Show } from "solid-js";

import type { TimelinePoint } from "~/lib/analytics/timeline";

interface ScoreChartProps {
  points: TimelinePoint[];
  /** Draw the perfect-performance line beside the sung score. */
  showPerfect?: boolean;
  scoreLabel: string;
  perfectLabel?: string;
  class?: string;
}

const WIDTH = 640;
const HEIGHT = 180;
const PAD = { top: 16, right: 16, bottom: 28, left: 52 };

function linePath(points: TimelinePoint[], key: "score" | "perfect", maxT: number) {
  if (points.length === 0) return "";
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  return points
    .map((point, index) => {
      const x = PAD.left + (maxT <= 0 ? 0 : (point.t / maxT) * innerW);
      const y = PAD.top + innerH - (point[key] / 100_000) * innerH;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export default function ScoreChart(props: ScoreChartProps) {
  const maxT = createMemo(() => Math.max(1, ...props.points.map((point) => point.t)));
  const ticks = [0, 25_000, 50_000, 75_000, 100_000];

  return (
    <div class={props.class}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} class="h-auto w-full" aria-label={props.scoreLabel}>
        <For each={ticks}>
          {(tick) => {
            const y = PAD.top + (HEIGHT - PAD.top - PAD.bottom) * (1 - tick / 100_000);
            return (
              <g>
                <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} stroke="rgba(255,255,255,0.12)" />
                <text x={PAD.left - 8} y={y + 4} text-anchor="end" fill="rgba(255,255,255,0.55)" font-size="11">
                  {tick / 1000}k
                </text>
              </g>
            );
          }}
        </For>
        <Show when={props.showPerfect}>
          <path d={linePath(props.points, "perfect", maxT())} fill="none" stroke="#fbbf24" stroke-width="2.5" />
        </Show>
        <path d={linePath(props.points, "score", maxT())} fill="none" stroke="#38bdf8" stroke-width="3" />
      </svg>
      <div class="mt-2 flex gap-4 text-sm text-white/70">
        <span class="flex items-center gap-2">
          <span class="inline-block h-0.5 w-4 bg-sky-400" />
          {props.scoreLabel}
        </span>
        <Show when={props.showPerfect && props.perfectLabel}>
          <span class="flex items-center gap-2">
            <span class="bg-amber-400 inline-block h-0.5 w-4" />
            {props.perfectLabel}
          </span>
        </Show>
      </div>
    </div>
  );
}
