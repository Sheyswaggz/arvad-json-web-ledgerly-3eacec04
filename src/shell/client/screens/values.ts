import { moneyFormat } from "../../kit/money";
import type { Tone } from "../../kit/StatusPill";
import type { OutputEntry } from "./registry";

/** How one value draws, decided from its output's kind: text, a figure, a pill, a person, a time, or nothing. */
export type ValueView =
  | { draw: "none" }
  | { draw: "text"; text: string }
  /** Tabular figures, right-aligned in a table. */
  | { draw: "figure"; text: string }
  /** An enum value: a pill only for a tone off neutral (research/ui-quality.md §4a); a neutral one reads as text. */
  | { draw: "status"; label: string; tone: Tone }
  | { draw: "person"; name: string }
  | { draw: "time"; iso: string; withTime: boolean };

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});
const DURATION_UNIT = {
  seconds: "second",
  minutes: "minute",
  hours: "hour",
  days: "day",
} as const;

const isBlank = (value: unknown) =>
  value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length);

/** The tags a row shows before "+n". */
export const TAGS_SHOWN = 2;

/**
 * A value as its output reads, with copy read through `label` (a copy key to its text) and people through `people`
 * (a user id to a name). A value of the wrong form for its kind draws nothing, never a raw value.
 */
export function valueView(
  output: OutputEntry,
  value: unknown,
  label: (key: string, params?: Record<string, string>) => string,
  people: ReadonlyMap<string, string>,
): ValueView {
  if (isBlank(value)) return { draw: "none" };
  switch (output.kind) {
    case "text":
      return typeof value === "string" ? { draw: "text", text: value } : { draw: "none" };
    case "number":
      return typeof value === "number"
        ? { draw: "figure", text: number.format(value) }
        : { draw: "none" };
    case "money":
      return typeof value === "number" && output.money
        ? { draw: "figure", text: moneyFormat(output.money)(value) }
        : { draw: "none" };
    case "percent":
      return typeof value === "number"
        ? { draw: "figure", text: percent.format(value / 100) }
        : { draw: "none" };
    case "duration": {
      if (typeof value !== "number") return { draw: "none" };
      const unit = new Intl.NumberFormat("en-US", {
        style: "unit",
        unit: DURATION_UNIT[output.unit ?? "minutes"],
        unitDisplay: "short",
        maximumFractionDigits: 0,
      });
      return { draw: "figure", text: unit.format(value) };
    }
    case "date":
    case "datetime":
      return typeof value === "string" && !Number.isNaN(Date.parse(value))
        ? { draw: "time", iso: value, withTime: output.kind === "datetime" }
        : { draw: "none" };
    case "status": {
      const entry = typeof value === "string" ? output.values?.[value] : undefined;
      return entry
        ? { draw: "status", label: label(entry.label), tone: entry.tone }
        : { draw: "none" };
    }
    case "person": {
      const name = typeof value === "string" ? people.get(value) : undefined;
      return name ? { draw: "person", name } : { draw: "none" };
    }
    case "tags": {
      if (!Array.isArray(value)) return { draw: "none" };
      const tags = value.filter((v): v is string => typeof v === "string");
      const shown = tags.slice(0, TAGS_SHOWN).join(", ");
      const rest = tags.length - TAGS_SHOWN;
      return {
        draw: "text",
        text:
          rest > 0
            ? label("shell.screen.tagsMore", {
                tags: shown,
                count: String(rest),
              })
            : shown,
      };
    }
    case "boolean":
      return typeof value === "boolean"
        ? {
            draw: "text",
            text: label(value ? "shell.screen.yes" : "shell.screen.no"),
          }
        : { draw: "none" };
    case "link": {
      const title =
        typeof value === "object" && value !== null && "title" in value
          ? (value as { title: unknown }).title
          : undefined;
      return typeof title === "string" && title ? { draw: "text", text: title } : { draw: "none" };
    }
    case "file": {
      const name =
        typeof value === "object" && value !== null && "name" in value
          ? (value as { name: unknown }).name
          : undefined;
      return typeof name === "string" && name ? { draw: "text", text: name } : { draw: "none" };
    }
  }
}

/** A table column's alignment for an output: figures line up on the right. */
export function alignOf(output: OutputEntry): "start" | "end" {
  return ["number", "money", "percent", "duration"].includes(output.kind) ? "end" : "start";
}
