// A custom screen as the app holds it: the definition's screen with every copy reference turned into its copy key
// (`screen.<id>.<region>.<n>.<path>` for literal text, the named key otherwise). The compiler writes each screen as a
// literal of these types in src/generated/screens/<id>.ts; the engine's spec/screens.ts and spec/templates.ts hold
// the same interfaces over the definition.

/** A copy key: the screen's own (`screen.<id>.…`), a component's (`sections.<type>.…`) or an owner's. */
export type CopyKey = string;

/** A list source and the selector a section reads it through (`all`, or one the source declares). */
export interface Binding {
  source: string;
  selector: string;
}

/** The outputs of an aggregate source. */
export type AggregateOutput = "value" | "change" | "series" | "breakdown";

/** One output of an aggregate source. */
export interface AggregateBinding {
  source: string;
  output: AggregateOutput;
}

/** An output field of the bound source. */
export type FieldRef = string;

/** A list's order: one sortable output, ascending or descending. */
export interface Sort {
  field: FieldRef;
  dir: "asc" | "desc";
}

/** A list row: title, at most two quiet facts on the meta line, one trailing value. */
export interface RowTemplate {
  /** A text or link output. */
  title: FieldRef;
  leading:
    | { kind: "avatar"; field: FieldRef }
    | { kind: "image"; field: FieldRef }
    | { kind: "glyph" }
    | "none";
  meta: [FieldRef | "none", FieldRef | "none"];
  /** A number, money, percent, duration, date, datetime or person output. */
  trailing: FieldRef | "none";
}

/** A card: title plus at most two quiet facts, an optional cover. */
export interface CardTemplate {
  title: FieldRef;
  cover: FieldRef | "none";
  facts: [FieldRef | "none", FieldRef | "none"];
}

/** A table column: header from the output's label, alignment and figures from its kind. */
export interface ColumnTemplate {
  field: FieldRef;
  width: "auto" | "narrow" | "wide";
}

/** The detail pane of a split view: a compact property list, label and value on one line each. */
export interface DetailTemplate {
  title: FieldRef;
  /** One to eight outputs. */
  properties: FieldRef[];
  /** The detail route the pane's header opens. */
  route: string;
}

/** A press in a header, hero, banner, empty state, quick actions or a composed block's button. */
export type ScreenAction =
  | { kind: "action"; action: string }
  | { kind: "screen"; screen: string }
  | { kind: "link"; link: string };

/** Pressing a row or card: open a detail route of the row's entity, run one of the source's row actions, or nothing. */
export type RowAction =
  { kind: "open"; route: string } | { kind: "run"; api: string } | { kind: "none" };

/** What a section shows when its source has no rows. */
export interface EmptySpec {
  /** At most 40 characters. */
  title: CopyKey;
  /** At most 140 characters. */
  body: CopyKey;
  action: ScreenAction | "none";
}

// ---------------------------------------------------------------- sections

export interface StatRowSection {
  type: "statRow";
  /** Two to four figures; each source an aggregate with a trend. */
  stats: { label: CopyKey; value: AggregateBinding }[];
}
export interface ListSection {
  type: "list";
  heading: CopyKey;
  source: Binding;
  row: RowTemplate;
  search: boolean;
  /** 3 to 20 rows; "Show all" opens the source's list route past it. */
  limit: number;
  onPress: RowAction;
  empty: EmptySpec;
}
export interface DataTableSection {
  type: "dataTable";
  heading: CopyKey;
  source: Binding;
  /** Two to eight columns. */
  columns: ColumnTemplate[];
  sort: FieldRef | "none";
  select: boolean;
  onPress: RowAction;
  pageSize: 10 | 25 | 50;
  empty: EmptySpec;
}
export interface BoardSection {
  type: "board";
  heading: CopyKey;
  source: Binding;
  /** A status output: the field the source's move sets. */
  lanes: FieldRef;
  card: CardTemplate;
  onPress: RowAction;
  empty: EmptySpec;
}
export interface ChartSection {
  type: "chart";
  heading: CopyKey;
  kind: "bar" | "line";
  /** A `series` or `breakdown` output. */
  value: AggregateBinding;
}
export interface TimelineSection {
  type: "timeline";
  heading: CopyKey;
  source: Binding;
  /** A date or datetime output. */
  at: FieldRef;
  row: RowTemplate;
  limit: number;
  onPress: RowAction;
  empty: EmptySpec;
}
export interface CalendarGridSection {
  type: "calendarGrid";
  heading: CopyKey;
  source: Binding;
  /** A datetime output. */
  at: FieldRef;
  title: FieldRef;
  view: "month" | "week";
  onPress: RowAction;
}
export interface ActivityFeedSection {
  type: "activityFeed";
  heading: CopyKey;
  source: { source: string };
  /** 5 to 20 lines. */
  limit: number;
}
export interface SplitViewSection {
  type: "splitView";
  heading: CopyKey;
  source: Binding;
  row: RowTemplate;
  detail: DetailTemplate;
  search: boolean;
  empty: EmptySpec;
}
export interface BannerSection {
  type: "banner";
  tone: "info" | "warning" | "success";
  /** At most 140 characters. */
  text: CopyKey;
  action: ScreenAction | "none";
  when: { value: AggregateBinding; above: number } | "always";
}
export interface CarouselSection {
  type: "carousel";
  heading: CopyKey;
  source: Binding;
  card: CardTemplate;
  /** 3 to 12 cards. */
  limit: number;
  onPress: RowAction;
  empty: EmptySpec;
}
export interface QuickActionsSection {
  type: "quickActions";
  heading: CopyKey | "none";
  /** Two to six actions. */
  actions: ScreenAction[];
}
export interface ProgressSection {
  type: "progress";
  /** At most 24 characters. */
  label: CopyKey;
  value: AggregateBinding;
  target: AggregateBinding | { constant: number };
  tone: "neutral" | "success";
}
export interface HeroSection {
  type: "hero";
  /** At most 48 characters. */
  title: CopyKey;
  /** At most 160 characters. */
  body: CopyKey;
  action: ScreenAction | "none";
  /** `none` or a design-system illustration id. */
  art: string;
}
export interface SegmentedSection {
  type: "segmented";
  /** Two to five selector ids of the body's source, or `all`; labels come from the registry's selectors. */
  options: string[];
  /** The body section; its `source.selector` is replaced by the chosen option's. */
  body: ListSection | DataTableSection | BoardSection | TimelineSection;
}
export interface EmptyStateSection {
  type: "emptyState";
  /** At most 40 characters. */
  title: CopyKey;
  /** At most 140 characters. */
  body: CopyKey;
  action: ScreenAction | "none";
  art: string;
  /** Shown while this binding has no row; absent once it has one, never while loading. */
  whenEmpty: Binding;
}

/** The union of the sixteen components' sections; each carries `type`. */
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

/** The sixteen component types, in union order. */
export type SectionType = Section["type"];

// ---------------------------------------------------------------- composed blocks

/** The design-system base components a composed block is built from. */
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

/** A node of a composed block: one base component in a slot of its parent. */
export interface BlockNode {
  /** Local to the block. */
  id: string;
  /** Another node's id, or `root`. */
  parent: string;
  /** A content prop of the parent's descriptor (`children`, `footer`, `media`); `children` under the root. */
  slot: string;
  type: BlockType;
  /** Descriptor props of `type`, each set to one of its options. */
  props: Record<string, string>;
  bind:
    | { kind: "none" }
    | { kind: "copy"; copy: CopyKey }
    | {
        kind: "output";
        source: string;
        output: "value" | "change" | "series";
        /** What the figure counts: a stat's label and the value's accessible name. */
        label: CopyKey;
      }
    | { kind: "action"; label: CopyKey; action: ScreenAction };
}

// ---------------------------------------------------------------- screens

export type ScreenTemplateId = "overview" | "collection" | "feed";
export type RegionId = "summary" | "alerts" | "main" | "side" | "lead";

export type Region =
  | { region: RegionId; holds: "sections"; sections: Section[] }
  | { region: RegionId; holds: "block"; block: BlockNode[] };

/** A custom screen: a read-only page of sections and composed blocks at /screens/<id>. */
export interface ScreenSpec {
  id: string;
  template: ScreenTemplateId;
  /** The page header's h1. */
  title: CopyKey;
  /** The description line under the title. */
  description: CopyKey | "none";
  /** The sidebar and palette icon. */
  icon: string;
  /** The sidebar group: the shell's Views group, or a module's own. */
  placement: string;
  /** Action ids of a present owner. */
  header: { primary: string | "none"; secondary: string | "none" };
  regions: Region[];
}
