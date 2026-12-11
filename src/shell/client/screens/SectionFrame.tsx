import {
  Card,
  Chart,
  EmptyState,
  Grid,
  Heading,
  InlineNotification,
  Skeleton,
  Stack,
  Surface,
  useLoadingDelay,
} from "@app/ds";
import { useEffect, useId, useLayoutEffect, type ReactNode } from "react";
import { emptyIllustration } from "../../../generated/illustrations";
import { Loading, SkeletonLine } from "../../kit/Loading";
import { t, type MessageKey } from "../i18n";
import { ActionButton } from "./ActionButton";
import { useScreenHost, useSectionSlot, type Presence, type Settled } from "./context";
import type { SectionState } from "./data";
import type { CopyKey, EmptySpec } from "./spec";
import "./screens.css";

/**
 * The loading layouts a section can take: each draws the places its loaded layout fills. `cards` have no cover and
 * `covers` a wide one; the `paged` kinds add a carousel's Previous and Next row above them; `split` is a list
 * column beside an empty detail pane, the list alone on a phone; `hero` is a hero's panel while its code loads;
 * `own` is a section that draws its own loading places (a stat row's figures, a timeline's days).
 */
export type SkeletonKind =
  | "rows"
  | "table"
  | "cards"
  | "covers"
  | "pagedCards"
  | "pagedCovers"
  | "lanes"
  | "chart"
  | "stats"
  | "calendar"
  | "split"
  | "hero"
  | "own";

/** What a section settled to, or nothing while it loads. */
export function settledOf(presence: Presence, state: SectionState): Settled | undefined {
  if (presence === "pending") return undefined;
  if (presence === "hidden") return "hidden";
  return state === "empty" ? "empty" : "shown";
}

/**
 * What a section settles to on a person's first visit, before it has a remembered layout: in the demo, whose seeded
 * data it expects, and in a new workspace, whose answers are empty.
 */
export interface FirstVisit {
  seeded: Settled;
  empty: Settled;
}

/** Rows, cards and lanes a skeleton draws: a list's first screen, not its whole length. */
const ROWS = 5;
const CARDS = 3;

/** Whether a section shows anything in a state: nothing for a person who cannot read it, nor when empty and hidden. */
export function presenceOf(
  state: SectionState,
  empty: EmptySpec | "hide",
  home: boolean,
): Presence {
  if (state === "denied") return "hidden";
  if (state === "loading") return "pending";
  // The home page shows a section only with data behind it (research/ui-quality.md §5).
  if (state === "empty" && (empty === "hide" || home)) return "hidden";
  return "shown";
}

function RowSkeleton() {
  return (
    <div className="screen-skeleton-row">
      <Skeleton shape="circle" />
      <Stack gap="xs">
        <SkeletonLine role="label.lg" width="lg" />
        <SkeletonLine role="caption" width="sm" />
      </Stack>
    </div>
  );
}

/** Loading cards, with a wide cover's place when the loaded cards have one, under a carousel's controls when paged. */
function CardsSkeleton({ cover, paged }: { cover: boolean; paged: boolean }) {
  const grid = (
    <Grid columns="1/2/3" gap="md">
      {Array.from({ length: CARDS }, (_, i) => (
        <Card
          key={i}
          state="loading"
          loadingLines={2}
          media={
            cover ? (
              <span className="screen-skeleton-cover">
                <Skeleton shape="fill" />
              </span>
            ) : undefined
          }
        />
      ))}
    </Grid>
  );
  if (!paged) return grid;
  return (
    <Stack gap="md">
      <Stack direction="row" gap="xs" align="center">
        <Skeleton shape="circle" />
        <Skeleton shape="circle" />
        <SkeletonLine role="label.md" width="sm" />
      </Stack>
      {grid}
    </Stack>
  );
}

const rowsSkeleton = (
  <Stack gap="md">
    {Array.from({ length: ROWS }, (_, i) => (
      <RowSkeleton key={i} />
    ))}
  </Stack>
);

/** The chart's own loading drawing at its size, its room kept and shown after the design system's delay. */
function ChartSkeleton() {
  const shown = useLoadingDelay(true);
  return (
    <div className="screen-skeleton-chart" data-shown={shown || undefined}>
      <Chart
        label={t("shell.screen.loading")}
        kind="bar"
        categories={[]}
        series={[]}
        state="loading"
        loadingLabel={t("shell.screen.loading")}
      />
    </div>
  );
}

/** A section's loading layout: the places its loaded layout fills, each after the design system's delay. */
export function SectionSkeleton({ kind }: { kind: SkeletonKind }) {
  switch (kind) {
    case "own":
      return null;
    case "rows":
      return rowsSkeleton;
    case "split":
      return (
        <div className="screen-skeleton-split">
          {rowsSkeleton}
          <div className="screen-skeleton-split-pane" />
        </div>
      );
    case "table":
      return (
        <Stack gap="md">
          <SkeletonLine role="label.md" width="full" />
          {Array.from({ length: ROWS }, (_, i) => (
            <SkeletonLine key={i} role="body.md" width="full" />
          ))}
        </Stack>
      );
    case "cards":
    case "covers":
    case "pagedCards":
    case "pagedCovers":
      return (
        <CardsSkeleton
          cover={kind === "covers" || kind === "pagedCovers"}
          paged={kind === "pagedCards" || kind === "pagedCovers"}
        />
      );
    case "lanes":
      return (
        <Grid columns="1/3" gap="md">
          {Array.from({ length: CARDS }, (_, i) => (
            <Stack key={i} gap="sm">
              <SkeletonLine role="title.sm" width="sm" />
              <Skeleton shape="block" />
              <Skeleton shape="block" />
            </Stack>
          ))}
        </Grid>
      );
    case "chart":
      return <ChartSkeleton />;
    case "stats":
      return (
        <Grid columns="1/2/3" gap="md">
          {Array.from({ length: CARDS }, (_, i) => (
            <Stack key={i} gap="xs">
              <SkeletonLine role="label.md" width="sm" />
              <SkeletonLine role="headline.md" width="md" />
              <SkeletonLine role="caption" width="sm" />
            </Stack>
          ))}
        </Grid>
      );
    case "calendar":
      return (
        <div className="screen-skeleton-calendar">
          <Skeleton shape="fill" />
        </div>
      );
    case "hero":
      return (
        <Surface surface="sunken" padding="lg" corner="card">
          <Stack gap="sm">
            <SkeletonLine role="headline.sm" width="lg" />
            <SkeletonLine role="headline.sm" width="md" />
            <SkeletonLine role="body.md" width="full" />
            <SkeletonLine role="body.md" width="md" />
            <span className="screen-skeleton-action">
              <Skeleton shape="fill" />
            </span>
          </Stack>
        </Surface>
      );
  }
}

/**
 * The frame of every section: its heading only with content, the skeleton of its loaded layout after the design
 * system's delay, the error with Retry, the designed empty state or nothing, the no-results state under the
 * section's own controls (its search stays in view), and nothing at all for a person who cannot read its source.
 */
export function SectionFrame({
  heading,
  state,
  empty,
  skeleton,
  firstVisit,
  retry,
  children,
}: {
  heading: CopyKey | "none";
  state: SectionState;
  empty: EmptySpec | "hide";
  skeleton: SkeletonKind;
  /** By default the seeded demo shows the section and an empty answer leaves its empty state or nothing. */
  firstVisit?: FirstVisit;
  retry: () => void;
  children: ReactNode;
}): ReactNode {
  const { home, layout } = useScreenHost();
  const slot = useSectionSlot();
  const id = useId();
  const presence = presenceOf(state, empty, home);
  const report = slot?.report;
  useLayoutEffect(() => {
    report?.(id, presence);
  }, [report, id, presence]);
  useLayoutEffect(() => () => report?.(id, null), [report, id]);
  // The loading pass draws what the section settled to last time, so an empty answer does not collapse a skeleton.
  const key = slot ? `s${slot.index}.${skeleton}` : undefined;
  const settled = settledOf(presence, state);
  useEffect(() => {
    if (key && settled) layout.write(key, settled);
  }, [key, settled, layout]);
  const hides = empty === "hide" || home;
  const first = firstVisit ?? { seeded: "shown", empty: hides ? "hidden" : "empty" };
  const expected: Settled = !key
    ? "shown"
    : ((layout.read(key) as Settled | undefined) ?? (layout.seeded ? first.seeded : first.empty));
  if (presence === "hidden") return null;
  if (presence === "pending" && hides && expected !== "shown") return null;
  const title = heading === "none" ? null : t(heading as MessageKey);
  const emptyState =
    empty === "hide" ? null : (
      <EmptyState
        size="section"
        headingLevel={3}
        title={t(empty.title as MessageKey)}
        illustration={emptyIllustration("first-run")}
        actions={
          empty.action === "none" ? undefined : (
            <ActionButton action={empty.action} emphasis="primary" />
          )
        }
      >
        {t(empty.body as MessageKey)}
      </EmptyState>
    );
  const body = (() => {
    switch (state) {
      case "loading":
        return (
          <Loading
            label={
              title ? t("shell.screen.loadingNamed", { section: title }) : t("shell.screen.loading")
            }
          >
            {expected === "empty" && emptyState ? (
              // Held unseen in its place, so the answer it expects lands without moving the page.
              <div className="screen-held" aria-hidden="true">
                {emptyState}
              </div>
            ) : skeleton === "own" ? (
              children
            ) : (
              <SectionSkeleton kind={skeleton} />
            )}
          </Loading>
        );
      case "error":
        return (
          <InlineNotification
            tone="danger"
            title={t("shell.screen.errorTitle")}
            actions={[{ label: t("shell.screen.retry"), onPress: retry }]}
          >
            {t("shell.error.retry")}
          </InlineNotification>
        );
      case "empty":
        return emptyState;
      case "noResults":
        return (
          <>
            {children}
            <EmptyState
              size="section"
              headingLevel={3}
              title={t("shell.screen.noResultsTitle")}
              illustration={emptyIllustration("no-results")}
            >
              {t("shell.screen.noResultsBody")}
            </EmptyState>
          </>
        );
      default:
        return children;
    }
  })();
  return (
    <section
      className="screen-section"
      data-state={state}
      {...(title ? { "aria-labelledby": id } : {})}
    >
      {title && (
        <Heading level={2} role="title.md" id={id}>
          {title}
        </Heading>
      )}
      {body}
    </section>
  );
}
