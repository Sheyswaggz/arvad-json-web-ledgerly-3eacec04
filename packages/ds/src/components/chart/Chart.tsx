"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { Disclosure } from "../disclosure/Disclosure.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { Cell, Column, Row, Table, TableBody, TableHeader } from "../table/Table.js";
import { chartAttributes, chartCopy, chartSlots as slots } from "./variants.js";

export interface ChartSeries {
  id: string;
  label: string;
  /** One value per category, in the categories' order. */
  values: number[];
}

export interface ChartProps {
  /** What the chart shows, with the period: its name as an image and the table's name. */
  label: string;
  kind: "bar" | "line" | "donut";
  /** The x-axis categories (months, stages); a donut's parts. */
  categories: string[];
  /** Up to eight series; a donut draws the first. */
  series: ChartSeries[];
  /** Format a value for the axis, the table and the image's description; default the locale's number format. */
  formatValue?: (value: number) => string;
  /** loading draws the plot area as a placeholder at the chart's size, with muted axes and no figures. */
  state?: "ready" | "loading";
  /** What screen readers hear while loading. Default "Loading chart". */
  loadingLabel?: string;
  className?: string;
}

/** The drawing's width before it is measured (and on the server). */
const BASE_W = 640;
const H = 300;
/** The room one category label is given before the labels are measured (on the server and the first frame). */
const LABEL_ROOM = 56;
/** The least gap between two category labels. */
const LABEL_GAP = 6;
/** A cut category label keeps at least this many characters before its ellipsis; less room thins the labels. */
const MIN_CHARS = 4;
const ELLIPSIS = "\u2026";
const PAD = { top: 12, right: 12, bottom: 28, left: 52 };
/** The gap between a value label and the plot. */
const TICK_GAP = 8;
/** The most of the drawing's width the value labels take before they are abbreviated (10K for 10,000). */
const LABEL_SHARE = 0.2;
const seriesSlot = (i: number) => slots[`series${(i % 8) + 1}` as keyof typeof slots];

/** Four ticks from zero to a round number at or above the largest value. */
function ticks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const step = 10 ** Math.floor(Math.log10(max / 4));
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * step).find((s) => s * 4 >= max) ?? step * 10;
  return [0, 1, 2, 3, 4].map((i) => i * nice);
}

/**
 * A value written short: the number formatValue printed, in the locale's compact notation, in the same currency
 * or unit text. The printed number, not the value, so a format that scales (cents to dollars) keeps its scale.
 */
function abbreviate(format: (v: number) => string, locale: string) {
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? ".";
  return (v: number) => {
    const full = format(v);
    const digits = full.match(/\d(?:[\d.,'\u2019\u00a0\u202f ]*\d)?/);
    if (!digits) return full;
    // Everything in the number but its digits and the decimal mark groups digits.
    const printed = Number([...digits[0]].map((c) => (c === decimal ? "." : /\d/.test(c) ? c : "")).join(""));
    return Number.isFinite(printed) ? full.replace(digits[0], compact.format(printed)) : full;
  };
}

/** Each category label's width after each of its characters, and the ellipsis's width, in drawing units. */
interface LabelWidths {
  key: string;
  ellipsis: number;
  prefixes: number[][];
}

interface CategoryLabel {
  text: string;
  /** The full label, when text is cut: the label's tooltip. */
  full?: string;
}

/**
 * Which category labels to draw, and how much of each: every label in full when each fits its band. Otherwise
 * a bar chart keeps a label under every bar, cut with an ellipsis, and drops every second (third…) label only
 * where a cut label would keep fewer than MIN_CHARS characters; a line chart, whose points run in order, drops
 * labels until the ones it draws fit in full. Drawn labels never overlap and never pass the drawing's edges.
 */
function categoryLabels(
  categories: string[],
  widths: LabelWidths | undefined,
  band: number,
  x: (i: number) => number,
  w: number,
  thinFirst: boolean,
): (CategoryLabel | null)[] {
  if (!widths) {
    const stride = Math.max(1, Math.ceil(LABEL_ROOM / Math.max(band, 1)));
    return categories.map((c, i) => (i % stride === 0 ? { text: c } : null));
  }
  const chars = categories.map((c) => Array.from(c));
  const full = (i: number) => widths.prefixes[i]?.at(-1) ?? 0;
  const least = (i: number) => (chars[i]!.length <= MIN_CHARS ? full(i) : Math.min(full(i), widths.prefixes[i]![MIN_CHARS - 1]! + widths.ellipsis));
  const need = thinFirst ? full : least;
  const room = (i: number, stride: number) => Math.max(0, Math.min(stride * band - LABEL_GAP, 2 * x(i), 2 * (w - x(i))));
  const shown = (stride: number) => categories.map((_, i) => i).filter((i) => i % stride === 0);
  let stride = 1;
  while (stride < categories.length && !shown(stride).every((i) => need(i) <= room(i, stride))) stride += 1;
  // A line chart with a label too long for the whole drawing keeps the stride a cut label needs.
  if (thinFirst && !shown(stride).every((i) => need(i) <= room(i, stride)))
    for (stride = 1; stride < categories.length && !shown(stride).every((i) => least(i) <= room(i, stride)); ) stride += 1;
  return categories.map((c, i) => {
    if (i % stride !== 0) return null;
    const fit = room(i, stride);
    if (full(i) <= fit) return { text: c };
    const prefixes = widths.prefixes[i]!;
    let kept = 0;
    while (kept < prefixes.length && prefixes[kept]! + widths.ellipsis <= fit) kept += 1;
    return { text: chars[i]!.slice(0, Math.max(kept, 1)).join("").trimEnd() + ELLIPSIS, full: c };
  });
}

function Axes({ categories, top, format, x, w, labels, left }: { categories: string[]; top: number[]; format: (v: number) => string; x: (i: number) => number; w: number; labels: (CategoryLabel | null)[]; left: number }) {
  const max = top[top.length - 1]!;
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  return (
    <>
      {top.map((t) => (
        <g key={t}>
          <line className={slots.grid} x1={left} x2={w - PAD.right} y1={y(t)} y2={y(t)} />
          <text className={slots.label} x={left - TICK_GAP} y={y(t)} textAnchor="end" dominantBaseline="middle">
            {format(t)}
          </text>
        </g>
      ))}
      <line className={slots.axis} x1={left} x2={w - PAD.right} y1={y(0)} y2={y(0)} />
      {categories.map((c, i) => {
        const l = labels[i];
        return l ? (
          <text key={c} className={slots.label} x={x(i)} y={H - 8} textAnchor="middle" data-category={c}>
            {l.full && <title>{l.full}</title>}
            {l.text}
          </text>
        ) : null;
      })}
    </>
  );
}

/**
 * Bars, lines or a donut, with a legend and the same numbers in a table under "Show the data". The drawing
 * is one image named by the label; the table is what screen readers and anyone who wants the figures use.
 * See GUIDE.md.
 */
export function Chart({ label, kind, categories, series, formatValue, state = "ready", loadingLabel = chartCopy.loading, className }: ChartProps) {
  const { locale } = useLocale();
  const format = formatValue ?? ((v: number) => new Intl.NumberFormat(locale).format(v));
  const { className: root, ...data } = chartAttributes({});
  const titleId = useId();
  // Drawn at the figure's own width (one unit per pixel), so text keeps its type size at any width.
  const figureRef = useRef<HTMLElement>(null);
  const [W, setW] = useState(BASE_W);
  useEffect(() => {
    const el = figureRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry?.contentRect.width ?? 0);
      if (width > 0) setW(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
    // The loading and loaded figures are different elements.
  }, [state]);
  // The value labels' gutter is as wide as the widest label drawn: measured once per set of ticks in full,
  // and in short form when the full labels would take more than LABEL_SHARE of a narrow drawing.
  const svgRef = useRef<SVGSVGElement>(null);
  const top = ticks(Math.max(0, ...series.flatMap((s) => s.values)));
  const tickKey = `${kind}:${top.join(",")}:${top.map(format).join("|")}`;
  const [labelRoom, setLabelRoom] = useState<{ key: string; full?: number; short?: number }>({ key: tickKey });
  const room = labelRoom.key === tickKey ? labelRoom : { key: tickKey };
  const short = room.full !== undefined && room.full + TICK_GAP > W * LABEL_SHARE;
  const tickFormat = short ? abbreviate(format, locale) : format;
  const widest = short ? room.short : room.full;
  const left = kind === "donut" || widest === undefined ? PAD.left : Math.ceil(widest) + TICK_GAP + 2;
  // Labels measured before the face loads are re-measured once it has.
  const [fontsReady, setFontsReady] = useState(0);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && setFontsReady((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || kind === "donut" || state === "loading" || fontsReady < 0) return;
    const labels = [...svg.querySelectorAll<SVGTextElement>('text[text-anchor="end"]')];
    if (!labels.length) return;
    const measured = Math.max(...labels.map((t) => t.getComputedTextLength()));
    const part = short ? "short" : "full";
    if (room[part] === undefined || Math.abs(room[part]! - measured) > 0.5) setLabelRoom({ ...room, [part]: measured });
  });
  // Category labels are measured once per set of categories and face, in a text element that is added for the
  // measurement and removed: the label's width after each of its characters, so a cut label fits its room.
  const categoryKey = `${categories.join("\u0000")}:${fontsReady}`;
  const [labelWidths, setLabelWidths] = useState<LabelWidths | undefined>();
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || kind === "donut" || state === "loading") return;
    const probe = document.createElementNS("http://www.w3.org/2000/svg", "text");
    probe.setAttribute("class", slots.label);
    probe.setAttribute("visibility", "hidden");
    probe.setAttribute("aria-hidden", "true");
    svg.appendChild(probe);
    const measure = (t: string) => {
      probe.textContent = t;
      const units = Array.from(t);
      let offset = 0;
      return units.map((u) => {
        offset += u.length;
        return probe.getSubStringLength(0, offset);
      });
    };
    const ellipsis = measure(ELLIPSIS).at(-1) ?? 0;
    const prefixes = categories.map(measure);
    probe.remove();
    setLabelWidths({ key: categoryKey, ellipsis, prefixes });
    // categoryKey stands for the categories and the face.
  }, [categoryKey, kind, state]);
  // Never negative: a chart measured narrower than its padding (a collapsed panel) draws an empty plot.
  const plotW = Math.max(0, W - left - PAD.right);
  const plotH = Math.max(0, H - PAD.top - PAD.bottom);
  const ringId = `ds-ring-${useId().replace(/[^\w-]/g, "")}`;
  if (state === "loading") {
    const [cx0, cy0, r, inner] = [W / 2, H / 2, H / 2 - 8, H / 4];
    const legendCount = Math.max(kind === "donut" ? categories.length : series.length, 2);
    return (
      <div {...data} aria-busy="true" className={cx(root, className)}>
        <span className="ds-visually-hidden">{loadingLabel}</span>
        <figure ref={figureRef} className={slots.figure} aria-hidden="true">
          <svg className={slots.svg} viewBox={`0 0 ${W} ${H}`}>
            {kind === "donut" ? (
              <>
                <clipPath id={ringId}>
                  <path
                    clipRule="evenodd"
                    d={`M ${cx0 - r} ${cy0} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z M ${cx0 - inner} ${cy0} a ${inner} ${inner} 0 1 0 ${2 * inner} 0 a ${inner} ${inner} 0 1 0 ${-2 * inner} 0 Z`}
                  />
                </clipPath>
                <foreignObject x={cx0 - r} y={cy0 - r} width={2 * r} height={2 * r} clipPath={`url(#${ringId})`}>
                  <Skeleton shape="fill" />
                </foreignObject>
              </>
            ) : (
              <>
                <foreignObject x={left} y={PAD.top} width={plotW} height={plotH}>
                  <Skeleton shape="fill" />
                </foreignObject>
                {[0.25, 0.5, 0.75].map((f) => (
                  <line key={f} className={slots.grid} x1={left} x2={W - PAD.right} y1={PAD.top + f * plotH} y2={PAD.top + f * plotH} />
                ))}
                <line className={slots.grid} x1={left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} />
              </>
            )}
          </svg>
        </figure>
        <ul className={slots.legend} aria-hidden="true">
          {Array.from({ length: legendCount }, (_, i) => (
            <li key={i} className={slots.legendItem}>
              <span className={slots.legendPlaceholder}>
                <Skeleton lines={1} role="label.md" />
              </span>
            </li>
          ))}
        </ul>
        <Disclosure title={chartCopy.showData} headingLevel={4} isDisabled>
          {null}
        </Disclosure>
      </div>
    );
  }
  const max = top[top.length - 1]!;
  const y = (v: number) => PAD.top + (1 - v / max) * plotH;
  const band = plotW / Math.max(categories.length, 1);
  const x = (i: number) => left + band * (i + 0.5);
  const xLabels = categoryLabels(categories, labelWidths?.key === categoryKey ? labelWidths : undefined, band, x, W, kind === "line");

  let drawing;
  if (kind === "donut") {
    const values = series[0]?.values ?? [];
    const total = values.reduce((a, b) => a + b, 0) || 1;
    const [cx0, cy0, r, inner] = [W / 2, H / 2, H / 2 - 8, H / 4];
    let angle = -Math.PI / 2;
    drawing = values.map((v, i) => {
      const sweep = (v / total) * Math.PI * 2;
      const [a0, a1] = [angle, (angle += sweep)];
      const large = sweep > Math.PI ? 1 : 0;
      const p = (rad: number, a: number) => `${cx0 + rad * Math.cos(a)} ${cy0 + rad * Math.sin(a)}`;
      return <path key={i} className={seriesSlot(i)} d={`M ${p(r, a0)} A ${r} ${r} 0 ${large} 1 ${p(r, a1)} L ${p(inner, a1)} A ${inner} ${inner} 0 ${large} 0 ${p(inner, a0)} Z`} />;
    });
  } else if (kind === "line") {
    drawing = (
      <>
        <Axes categories={categories} top={top} format={tickFormat} x={x} w={W} labels={xLabels} left={left} />
        {series.map((s, i) => (
          <polyline key={s.id} className={cx(seriesSlot(i), slots.line)} points={s.values.map((v, j) => `${x(j)},${y(v)}`).join(" ")} />
        ))}
      </>
    );
  } else {
    const barW = Math.max(0, (band * 0.7) / Math.max(series.length, 1));
    drawing = (
      <>
        <Axes categories={categories} top={top} format={tickFormat} x={x} w={W} labels={xLabels} left={left} />
        {series.map((s, i) =>
          s.values.map((v, j) => (
            <rect key={`${s.id}-${j}`} className={seriesSlot(i)} x={left + band * j + band * 0.15 + barW * i} y={Math.min(y(v), y(0))} width={barW} height={Math.abs(y(0) - y(v))} />
          )),
        )}
      </>
    );
  }

  const legendItems = kind === "donut" ? categories.map((c, i) => ({ id: c, label: c, i })) : series.map((s, i) => ({ id: s.id, label: s.label, i }));
  return (
    <div {...data} className={cx(root, className)}>
      <figure ref={figureRef} className={slots.figure}>
        <svg ref={svgRef} className={slots.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={titleId}>
          <title id={titleId}>{label}</title>
          {drawing}
        </svg>
      </figure>
      <ul className={slots.legend} aria-hidden="true">
        {legendItems.map((item) => (
          <li key={item.id} className={slots.legendItem}>
            <svg className={slots.swatch} viewBox="0 0 10 10" aria-hidden="true">
              <rect className={seriesSlot(item.i)} width="10" height="10" />
            </svg>
            {item.label}
          </li>
        ))}
      </ul>
      <Disclosure title={chartCopy.showData} headingLevel={4}>
        <Table aria-label={label}>
          <TableHeader>
            <Column isRowHeader>{chartCopy.category}</Column>
            {(kind === "donut" ? series.slice(0, 1) : series).map((s) => (
              <Column key={s.id} numeric>
                {s.label}
              </Column>
            ))}
          </TableHeader>
          <TableBody>
            {categories.map((c, j) => (
              <Row key={c} id={c}>
                <Cell>{c}</Cell>
                {(kind === "donut" ? series.slice(0, 1) : series).map((s) => (
                  <Cell key={s.id} numeric>
                    {format(s.values[j] ?? 0)}
                  </Cell>
                ))}
              </Row>
            ))}
          </TableBody>
        </Table>
      </Disclosure>
    </div>
  );
}
