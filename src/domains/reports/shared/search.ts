import { z } from "zod";

// Search params of the reports routes: every field has a default, so each route renders on a cold load.

/** The saved reports list: the search text, the source shown and the order. */
export const reportsSearch = z.object({
  q: z.string().max(80).default("").describe("Text the report names match"),
  source: z.string().max(80).default("all").describe("A source id, or all"),
  sort: z.enum(["updated", "name"]).default("updated").describe("Newest change first, or by name"),
});
export type ReportsSearch = z.infer<typeof reportsSearch>;

/** The library: the module whose sources show. */
export const librarySearch = z.object({
  module: z.string().max(80).default("all").describe("A module's sources, or all"),
});
export type LibrarySearch = z.infer<typeof librarySearch>;

/**
 * The builder's unsaved choices. Each field left at its default keeps the saved report's choice, so a link to the
 * builder with a changed grouping opens that draft, and a reload keeps it.
 */
export const builderSearch = z.object({
  measure: z.string().max(40).default("").describe("A measure id; empty keeps the saved one"),
  groupBy: z.string().max(40).default("").describe("A dimension id; empty keeps the saved one"),
  bucket: z
    .enum(["", "day", "week", "month", "quarter", "year"])
    .default("")
    .describe("A date grouping"),
  splitBy: z
    .string()
    .max(40)
    .default("")
    .describe("A dimension id, none for no split; empty keeps the saved one"),
  filters: z
    .string()
    .max(1200)
    .default("")
    .describe("Filters joined by commas, none for no filters"),
  range: z
    .enum([
      "",
      "all",
      "last7",
      "last30",
      "last90",
      "last365",
      "thisMonth",
      "thisQuarter",
      "thisYear",
    ])
    .default("")
    .describe("A period"),
  rangeOn: z.string().max(40).default("").describe("The date dimension the period applies to"),
  chart: z.enum(["", "bar", "line", "table"]).default("").describe("How the result draws"),
  sort: z.enum(["", "natural", "valueDesc", "valueAsc"]).default("").describe("The rows' order"),
});
export type BuilderSearch = z.infer<typeof builderSearch>;

/** The schedules list: which schedules show. */
export const schedulesSearch = z.object({
  status: z
    .enum(["all", "active", "paused"])
    .default("all")
    .describe("Active, paused or every schedule"),
  q: z.string().max(80).default("").describe("Text the report names match"),
});
export type SchedulesSearch = z.infer<typeof schedulesSearch>;
