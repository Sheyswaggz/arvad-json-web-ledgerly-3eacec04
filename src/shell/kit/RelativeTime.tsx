import { Tooltip, TooltipTrigger } from "@app/ds";
import { Focusable } from "react-aria-components";
import { appNow } from "../client/clock";

const rtf = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** "3 days ago", "in 2 hours", against the app's clock; the absolute date and time on hover and focus. */
export function relative(iso: string): string {
  const seconds = (Date.parse(iso) - appNow().getTime()) / 1000;
  for (const [unit, size] of STEPS)
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  return rtf.format(0, "minute");
}

export function RelativeTime({ iso }: { iso: string }) {
  const absolute = new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <TooltipTrigger>
      <Focusable>
        <time dateTime={iso} tabIndex={0}>
          {relative(iso)}
        </time>
      </Focusable>
      <Tooltip>{absolute}</Tooltip>
    </TooltipTrigger>
  );
}
