import { Avatar, Image, Text, type TextRole } from "@app/ds";
import { useCallback, type ReactNode } from "react";
import { GlyphTile } from "../../kit/GlyphTile";
import { RelativeTime } from "../../kit/RelativeTime";
import { StatusPill } from "../../kit/StatusPill";
import { fileHref } from "../files";
import { t, type MessageKey } from "../i18n";
import { useScreenHost } from "./context";
import { useOutputs } from "./data";
import { valueView, type ValueView } from "./values";
import "./screens.css";

/**
 * Where a value sits: a row or card title, the quiet meta line, a table cell, a row's trailing value, or inside a
 * heading, whose type role it inherits.
 */
export type ValuePlace = "title" | "meta" | "cell" | "trailing" | "heading";

const ROLE: Record<Exclude<ValuePlace, "heading">, TextRole> = {
  title: "label.lg",
  meta: "caption",
  cell: "body.md",
  trailing: "body.sm",
};

const label = (key: string, params?: Record<string, string>) => t(key as MessageKey, params);

/**
 * Every value a section shows: enum labels with tones (a pill only off neutral), people with their avatar, times
 * relative with the absolute date on hover and focus, money and numbers in tabular figures. Nothing for an empty
 * value. The element carries `data-value` (the output's kind), `data-place` and, for an enum, `data-tone`, which
 * the browser checks read.
 */
export function OutputValue({
  source,
  field,
  value,
  place,
}: {
  source: string;
  field: string;
  value: unknown;
  place: ValuePlace;
}): ReactNode {
  const { people } = useScreenHost();
  const output = useOutputs(source)[field];
  if (!output) throw new Error(`${field} is not an output of ${source}`);
  const view = valueView(output, value, label, people);
  if (view.draw === "none") return null;
  const quiet = place === "meta" || place === "trailing";
  const tone = quiet ? "secondary" : undefined;
  const words = (text: ReactNode) =>
    place === "heading" ? (
      text
    ) : (
      <Text role={ROLE[place]} tone={tone}>
        {text}
      </Text>
    );
  const mark = {
    className: "screen-value",
    "data-value": output.kind,
    "data-place": place,
    ...(view.draw === "status" ? { "data-tone": view.tone } : {}),
  };
  switch (view.draw) {
    case "status":
      return (
        <span {...mark}>
          {view.tone === "neutral" ? (
            words(view.label)
          ) : (
            <StatusPill label={view.label} tone={view.tone} />
          )}
        </span>
      );
    case "person":
      return (
        <span {...mark} data-person="">
          <Avatar name={view.name} size="sm" decorative />
          {words(view.name)}
        </span>
      );
    case "time":
      return <span {...mark}>{words(<RelativeTime iso={view.iso} />)}</span>;
    case "figure":
      return (
        <span {...mark} data-figure="">
          {words(view.text)}
        </span>
      );
    case "text":
      return <span {...mark}>{words(view.text)}</span>;
  }
}

/**
 * A file output drawn as a picture (a card's cover, a row's leading image): the stored image at `ratio`, or the
 * tinted glyph tile from the row's id and title when the row has none (research/ui-quality.md §6).
 */
export function OutputImage({
  source,
  field,
  value,
  seed,
  name,
  ratio = "wide",
}: {
  source: string;
  field: string;
  value: unknown;
  /** The row's id: the glyph tile's tint. */
  seed: string;
  /** The row's title: the glyph tile's initial, and nothing else (the image is decorative beside it). */
  name: string;
  ratio?: "square" | "wide" | "landscape";
}): ReactNode {
  const output = useOutputs(source)[field];
  if (!output || output.kind !== "file")
    throw new Error(`${field} is not a file output of ${source}`);
  const file = value as { key?: unknown; type?: unknown } | null | undefined;
  const image =
    file &&
    typeof file.key === "string" &&
    typeof file.type === "string" &&
    file.type.startsWith("image/");
  if (!image)
    return (
      <span className="screen-cover" data-ratio={ratio} data-value="file" data-place="cover">
        <GlyphTile seed={seed} name={name} size={ratio === "square" ? "md" : "lg"} />
      </span>
    );
  return (
    <span className="screen-cover" data-ratio={ratio} data-value="file" data-place="cover">
      <Image src={fileHref(file.key as string)} alt="" ratio={ratio} />
    </span>
  );
}

/**
 * How a source's values read as text, for the design-system parts that take strings (a board card and its lanes,
 * a calendar event): the same view OutputValue draws, with copy and people resolved.
 */
export function useValueView(source: string): (field: string, value: unknown) => ValueView {
  const { people } = useScreenHost();
  const outputs = useOutputs(source);
  return useCallback(
    (field: string, value: unknown) => {
      const output = outputs[field];
      if (!output) throw new Error(`${field} is not an output of ${source}`);
      return valueView(output, value, label, people);
    },
    [outputs, people, source],
  );
}
