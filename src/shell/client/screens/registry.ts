// The registry a screen route hands its host: what each bound source reads through, how its outputs read, the
// routes, screens and links a press opens, and the section components. The compiler writes it as
// src/generated/screens.ts (`SCREEN_REGISTRY`); a component reaches it only through the host's hooks.
import type { ComponentType, LazyExoticComponent } from "react";
import type { MoneyFormat, Path } from "../../api/registry-types";
import type { Tone } from "../../kit/StatusPill";
import type { SectionType } from "./spec";

/** The display kinds of an output (spec/sets.ts ColumnKind). */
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

/** An enum value as an output shows it: its label key (`<owner>.<entity>.<field>.<value>`) and tone. */
export interface ValueLabel {
  label: string;
  tone: Tone;
}

/** One output of a list source. */
export interface OutputEntry {
  kind: OutputKind;
  /** Copy key: the column header and the value's accessible name. */
  label: string;
  /** money: the currency and the digits stored below its unit. */
  money?: MoneyFormat;
  /** duration: the unit the integer field holds. */
  unit?: "seconds" | "minutes" | "hours" | "days";
  /** status: every enum value's label and tone. */
  values?: Readonly<Record<string, ValueLabel>>;
  /** The entity field orders the source's list. */
  sortable?: true;
}

/** A row action a list source declares: the API it calls with `{ id }`, its press and its undo. */
export interface RowActionEntry {
  path: Path;
  permission?: string;
  /** Copy key of the press (the owner's action over the API). */
  label: string;
  icon: string;
  /** The API the undo toast calls with `{ id }`. */
  undo?: Path;
}

export interface ListSourceEntry {
  kind: "list";
  /**
   * The procedure the rows come from. `source`: the source's own `sources.<id>.list`, which takes
   * `{ selector, q?, sort?, cursor? }`; `list`: the owner's list API, which takes `{ q?, sort?, cursor? }` and serves
   * only the `all` selector. Either answers `{ rows, next }`, `next` the cursor of the following page or null.
   */
  path: Path;
  input: "source" | "list";
  permission?: string;
  outputs: Readonly<Record<string, OutputEntry>>;
  /** Selector ids with their label keys (a segmented option's default label). */
  selectors: Readonly<Record<string, { label: string }>>;
  /** Row actions by API id. */
  rowActions: Readonly<Record<string, RowActionEntry>>;
  /** A board move: the update API (called with `{ id, [field]: value }`) and the enum field it sets. */
  move?: { path: Path; field: string; permission?: string };
  /** The owner's list route, for "Show all"; absent when the person has no list page for it. */
  listRoute?: string;
  /** What a write through this source refreshes: the owner's procedure family. */
  refresh: Path;
}

export interface AggregateSourceEntry {
  kind: "aggregate";
  /**
   * The source's procedure: it answers `{ value, previous, series }` (`previous` null and `series` empty without a
   * trend) and, with a groupBy, `breakdown: { key, value }[]`.
   */
  path: Path;
  permission?: string;
  /** How the value reads. */
  show: "number" | "money" | "duration" | "percent";
  money?: MoneyFormat;
  /** duration: the unit the summed field holds; absent, minutes. */
  unit?: "seconds" | "minutes" | "hours" | "days";
  /** The trend's period, for the change's "vs last week". */
  period?: "day" | "week" | "month";
  /** The groupBy field's values, when it is an enum. */
  groups?: Readonly<Record<string, ValueLabel>>;
  /** The groupBy field is a person: each key a user id. */
  groupsArePeople?: true;
  /** A rise is bad news (an overdue count): the change reads as negative when the figure goes up. */
  higherIsBetter?: false;
}

export interface ActivitySourceEntry {
  kind: "activity";
  /**
   * The source's `sources.<id>.activity` procedure, which takes `{ limit }` and answers the entity's record history,
   * newest first: `{ id, kind, title, actor, recordId, createdAt }[]`.
   */
  path: Path;
  permission?: string;
  /** The entity's detail route, so each line opens its record. */
  route?: RouteEntry;
}

export type SourceEntry = ListSourceEntry | AggregateSourceEntry | ActivitySourceEntry;

/** A detail route: its path and the param that takes the row's id. */
export interface RouteEntry {
  to: string;
  param: string;
  permission?: string;
}

/** Another custom screen a press may open. */
export interface ScreenEntry {
  title: string;
  icon: string;
  /** The permissions of its sources' list APIs: the screen is shown to a person who holds any; empty, to everyone. */
  permissions: readonly string[];
}

/** An external link of the definition: its label key and URL. */
export interface LinkEntry {
  label: string;
  url: string;
}

/** What every section receives: its spec, its place on the screen and the screen's id. */
export interface SectionProps<S> {
  spec: S;
  /** The section's place among the screen's sections, top to bottom: its URL state sits under `s<index>.`. */
  index: number;
  screen: string;
}

/** A section component as the registry holds it (lazily imported per screen). */
export type SectionComponent =
  ComponentType<SectionProps<never>> | LazyExoticComponent<ComponentType<SectionProps<never>>>;

/** A design-system descriptor as components.json ships it: its props' options and its slots' accepted types. */
export interface BlockDescriptor {
  id: string;
  props: Readonly<Record<string, { options: readonly { id: string }[]; default?: string }>>;
  accepts: Readonly<Record<string, readonly string[]>>;
}

export interface ScreenRegistry {
  sources: Readonly<Record<string, SourceEntry>>;
  routes: Readonly<Record<string, RouteEntry>>;
  screens: Readonly<Record<string, ScreenEntry>>;
  links: Readonly<Record<string, LinkEntry>>;
  /** The descriptors of the block types the screens' composed blocks use (components.json entries). */
  blocks: Readonly<Record<string, BlockDescriptor>>;
  /** The components the definition's screens use. */
  sections: Partial<Record<SectionType, SectionComponent>>;
  /** The screen the definition names as its home page, else `none`. */
  home: string | "none";
}
