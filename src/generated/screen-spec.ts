// Generated from the app definition; regenerate instead of editing.
import type { IconId } from "@app/ds/icons";
import type { MessageKey } from "../shell/client/i18n";
import type { ActionId, LinkId, ScreenId } from "./actions";
import type {
  ActivitySourceId,
  AggregateOutputs,
  AggregateSourceId,
  ListSourceId,
  SourceDetailRoutes,
  SourceMoves,
  SourceOutputs,
  SourceRowActions,
  SourceSelectors,
  SourceSortable,
  TrendSourceId,
} from "./sources";

export type BlockType =
  | "stack"
  | "grid"
  | "box"
  | "surface"
  | "card"
  | "heading"
  | "text"
  | "stat"
  | "badge"
  | "button"
  | "link"
  | "image"
  | "divider";

/** A copy key: literal text in the definition got one from its JSON path. */
export type CopyRef = MessageKey;

/** A press: an owner's action, another screen or a declared link. */
export type ScreenAction =
  | { kind: "action"; action: ActionId }
  | { kind: "screen"; screen: ScreenId }
  | { kind: "link"; link: LinkId };

export type OutputKind =
  | "text"
  | "number"
  | "money"
  | "percent"
  | "date"
  | "datetime"
  | "duration"
  | "status"
  | "person"
  | "tags"
  | "boolean"
  | "link"
  | "file";

/** The outputs of list source S that read as one of K. */
export type OutputOf<S extends ListSourceId, K extends OutputKind> = {
  [F in keyof SourceOutputs[S]]: SourceOutputs[S][F] extends K ? F : never;
}[keyof SourceOutputs[S]];
type Fact<S extends ListSourceId> = OutputOf<S, Exclude<OutputKind, "file">>;
type Title<S extends ListSourceId> = OutputOf<S, "text" | "link">;

export interface Binding<S extends ListSourceId> {
  source: S;
  selector: SourceSelectors[S] | "all";
}

/** Pressing a row or card: open a detail route of its entity, run a row action, or nothing. */
export type RowAction<S extends ListSourceId> =
  | { kind: "open"; route: SourceDetailRoutes[S] }
  | { kind: "run"; api: SourceRowActions[S] }
  | { kind: "none" };

export interface RowTemplate<S extends ListSourceId> {
  title: Title<S>;
  leading:
    | { kind: "avatar"; field: OutputOf<S, "person"> }
    | { kind: "image"; field: OutputOf<S, "file"> }
    | { kind: "glyph" }
    | "none";
  meta: [Fact<S> | "none", Fact<S> | "none"];
  trailing:
    | OutputOf<S, "number" | "money" | "percent" | "duration" | "date" | "datetime" | "person">
    | "none";
}

export interface CardTemplate<S extends ListSourceId> {
  title: Title<S>;
  cover: OutputOf<S, "file"> | "none";
  facts: [Fact<S> | "none", Fact<S> | "none"];
}

export interface ColumnTemplate<S extends ListSourceId> {
  field: OutputOf<S, OutputKind>;
  width: "auto" | "narrow" | "wide";
}

export interface DetailTemplate<S extends ListSourceId> {
  title: Title<S>;
  properties: Fact<S>[];
  route: SourceDetailRoutes[S];
}

export interface EmptySpec {
  title: CopyRef;
  body: CopyRef;
  action: ScreenAction | "none";
}

export type AggregateOutput = "value" | "change" | "series" | "breakdown";

/** One output of an aggregate source among O, over the sources in A. */
export type AggregateBinding<
  O extends AggregateOutput,
  A extends AggregateSourceId = AggregateSourceId,
> = {
  [S in A]: { source: S; output: Extract<AggregateOutputs[S], O> };
}[A];

export interface ListSectionOf<S extends ListSourceId> {
  type: "list";
  heading: CopyRef;
  source: Binding<S>;
  row: RowTemplate<S>;
  search: boolean;
  limit: number;
  onPress: RowAction<S>;
  empty: EmptySpec;
}
export interface DataTableSectionOf<S extends ListSourceId> {
  type: "dataTable";
  heading: CopyRef;
  source: Binding<S>;
  columns: ColumnTemplate<S>[];
  sort: SourceSortable[S] | "none";
  select: boolean;
  onPress: RowAction<S>;
  pageSize: 10 | 25 | 50;
  empty: EmptySpec;
}
export interface BoardSectionOf<S extends ListSourceId> {
  type: "board";
  heading: CopyRef;
  source: Binding<S>;
  lanes: SourceMoves[S];
  card: CardTemplate<S>;
  onPress: RowAction<S>;
  empty: EmptySpec;
}
export interface TimelineSectionOf<S extends ListSourceId> {
  type: "timeline";
  heading: CopyRef;
  source: Binding<S>;
  at: OutputOf<S, "date" | "datetime">;
  row: RowTemplate<S>;
  limit: number;
  onPress: RowAction<S>;
  empty: EmptySpec;
}
export interface CalendarGridSectionOf<S extends ListSourceId> {
  type: "calendarGrid";
  heading: CopyRef;
  source: Binding<S>;
  at: OutputOf<S, "datetime">;
  title: Title<S>;
  view: "month" | "week";
  onPress: RowAction<S>;
}
export interface SplitViewSectionOf<S extends ListSourceId> {
  type: "splitView";
  heading: CopyRef;
  source: Binding<S>;
  row: RowTemplate<S>;
  detail: DetailTemplate<S>;
  search: boolean;
  empty: EmptySpec;
}
export interface CarouselSectionOf<S extends ListSourceId> {
  type: "carousel";
  heading: CopyRef;
  source: Binding<S>;
  card: CardTemplate<S>;
  limit: number;
  onPress: RowAction<S>;
  empty: EmptySpec;
}
export interface SegmentedSectionOf<S extends ListSourceId> {
  type: "segmented";
  /** Selector ids of the body's source; each option is labelled by its selector's own label. */
  options: (SourceSelectors[S] | "all")[];
  /** The body section; its source's selector is ignored. */
  body: ListSectionOf<S> | DataTableSectionOf<S> | BoardSectionOf<S> | TimelineSectionOf<S>;
}

type OverLists<T extends { [S in ListSourceId]: unknown }> = T[ListSourceId];
export type ListSection = OverLists<{ [S in ListSourceId]: ListSectionOf<S> }>;
export type DataTableSection = OverLists<{ [S in ListSourceId]: DataTableSectionOf<S> }>;
export type BoardSection = OverLists<{ [S in ListSourceId]: BoardSectionOf<S> }>;
export type TimelineSection = OverLists<{ [S in ListSourceId]: TimelineSectionOf<S> }>;
export type CalendarGridSection = OverLists<{ [S in ListSourceId]: CalendarGridSectionOf<S> }>;
export type SplitViewSection = OverLists<{ [S in ListSourceId]: SplitViewSectionOf<S> }>;
export type CarouselSection = OverLists<{ [S in ListSourceId]: CarouselSectionOf<S> }>;
export type SegmentedSection = OverLists<{ [S in ListSourceId]: SegmentedSectionOf<S> }>;

export interface StatRowSection {
  type: "statRow";
  stats: { label: CopyRef; value: AggregateBinding<AggregateOutput, TrendSourceId> }[];
}
export interface ChartSection {
  type: "chart";
  heading: CopyRef;
  kind: "bar" | "line";
  value: AggregateBinding<"series" | "breakdown">;
}
export interface ActivityFeedSection {
  type: "activityFeed";
  heading: CopyRef;
  source: { source: ActivitySourceId };
  limit: number;
}
export interface BannerSection {
  type: "banner";
  tone: "info" | "warning" | "success";
  text: CopyRef;
  action: ScreenAction | "none";
  when: { value: AggregateBinding<"value">; above: number } | "always";
}
export interface QuickActionsSection {
  type: "quickActions";
  heading: CopyRef | "none";
  actions: ScreenAction[];
}
export interface ProgressSection {
  type: "progress";
  label: CopyRef;
  value: AggregateBinding<"value">;
  target: AggregateBinding<"value"> | { constant: number };
  tone: "neutral" | "success";
}
export interface HeroSection {
  type: "hero";
  title: CopyRef;
  body: CopyRef;
  action: ScreenAction | "none";
  art: string;
}
export interface EmptyStateSection {
  type: "emptyState";
  title: CopyRef;
  body: CopyRef;
  action: ScreenAction | "none";
  art: string;
  whenEmpty: OverLists<{ [S in ListSourceId]: Binding<S> }>;
}

/** Every section a screen may hold; each carries its component's type. */
export type Section =
  | StatRowSection
  | ListSection
  | DataTableSection
  | BoardSection
  | ChartSection
  | TimelineSection
  | CalendarGridSection
  | ActivityFeedSection
  | SplitViewSection
  | BannerSection
  | CarouselSection
  | QuickActionsSection
  | ProgressSection
  | HeroSection
  | SegmentedSection
  | EmptyStateSection;
export type SectionType = Section["type"];

/** A composed block's node: one base component in a slot of its parent. */
export interface BlockNode {
  id: string;
  parent: string;
  slot: string;
  type: BlockType;
  props: Record<string, string>;
  bind:
    | { kind: "none" }
    | { kind: "copy"; copy: CopyRef }
    | {
        kind: "output";
        source: AggregateSourceId;
        output: "value" | "change" | "series";
        label: CopyRef;
      }
    | { kind: "action"; label: CopyRef; action: ScreenAction };
}

export type RegionId = "summary" | "alerts" | "main" | "side" | "lead";
export type Region =
  | { region: RegionId; holds: "sections"; sections: Section[] }
  | { region: RegionId; holds: "block"; block: BlockNode[] };

/** A custom screen as the screen host draws it. */
export interface ScreenSpec {
  id: ScreenId;
  template: "overview" | "collection" | "feed";
  title: CopyRef;
  description: CopyRef | "none";
  icon: IconId;
  placement: string;
  header: { primary: ActionId | "none"; secondary: ActionId | "none" };
  regions: Region[];
}
