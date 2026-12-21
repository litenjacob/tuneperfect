import * as v from "valibot";

export const timelinePointSchema = v.object({
  t: v.pipe(v.number(), v.integer(), v.minValue(0)),
  score: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(100_000)),
  perfect: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(100_000)),
});

export const difficultySchema = v.picklist(["easy", "medium", "hard"]);
