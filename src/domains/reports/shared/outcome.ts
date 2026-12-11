import { z } from "zod";
import { MAX_CATEGORIES, MAX_SERIES, OUTCOME_MAX } from "./limits";
import type { ReportResult } from "./result";

export { OUTCOME_MAX };

// ============================================================================
// RUN OUTCOMES
//
// A run answers with the report's row whose `result` field holds the outcome as
// JSON: the figures, or the reason the report cannot run for this person. The
// server writes it into the answer only, never into the table, so a person
// only ever sees figures computed under their own permissions.
// ============================================================================

export const PROBLEMS = [
  "unknown-source",
  "unknown-measure",
  "unknown-group",
  "unknown-split",
  "unknown-range",
  "unknown-filter",
  "invalid",
  "no-access",
] as const;
export type Problem = (typeof PROBLEMS)[number];

const resultSchema = z.strictObject({
  categories: z.array(z.string().max(80)).max(MAX_CATEGORIES),
  series: z
    .array(
      z.strictObject({ key: z.string().max(80), values: z.array(z.number()).max(MAX_CATEGORIES) }),
    )
    .max(MAX_SERIES),
  total: z.number().nullable(),
  previous: z.number().nullable(),
  truncated: z.boolean(),
  labels: z.record(z.string().max(80), z.string().max(200)).optional(),
  money: z
    .strictObject({
      currency: z.string().regex(/^[A-Z]{3}$/),
      excluded: z.int().min(0),
    })
    .optional(),
});

export const outcomeSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("ok"), result: resultSchema, ranAt: z.string().max(40) }),
  z.strictObject({ status: z.literal("problem"), problem: z.enum(PROBLEMS) }),
]);
export type Outcome = z.infer<typeof outcomeSchema>;

export const okOutcome = (result: ReportResult, ranAt: Date): Outcome => ({
  status: "ok",
  result,
  ranAt: ranAt.toISOString(),
});
export const problemOutcome = (problem: Problem): Outcome => ({ status: "problem", problem });

/** The outcome a run answered with; a missing or unreadable one reads as invalid. */
export function readOutcome(json: string | null | undefined): Outcome {
  if (!json) return problemOutcome("invalid");
  try {
    const parsed = outcomeSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : problemOutcome("invalid");
  } catch {
    return problemOutcome("invalid");
  }
}
