import type { IconId } from "@app/ds/icons";
import type { ActivityFeedEntry, ActivityTone } from "@app/kit/activity-feed";

/** How a field's values read in a record's activity. */
export type ActivityFieldKind =
  "text" | "number" | "enum" | "person" | "datetime" | "boolean" | "tags";

/** A field the activity shows changes of; fields a page does not list still count toward "made changes". */
export interface ActivityField {
  /** The field's label, from the module's copy. */
  label: string;
  /** How its values read. Default text. */
  kind?: ActivityFieldKind;
  /** The value as text, in place of the kind's reading; null for an empty value. */
  format?: (value: unknown) => string | null;
}

/** One field an event changed, as the server sends it. */
export interface RecordActivityChange {
  /** The field's id. */
  field: string;
  /** The value after the change. */
  to: unknown;
  /** The value before; absent when the log does not hold it. */
  from?: unknown;
}

/** One event of a record's history, as the server sends it. */
export interface RecordActivityEvent {
  /** The event's id. */
  id: string;
  /** The audit kind, such as `<module>.<entity>.updated`. */
  kind: string;
  /** The actor's name, or null when the app acted. */
  actor: string | null;
  /** When it happened, ISO 8601. */
  createdAt: string;
  /** The fields it changed. */
  changes: RecordActivityChange[];
}

/** The words and lookups the activity reads values with. */
export interface ActivityWords {
  /** The kind's phrase after the actor: "created this", "changed", "made changes". */
  verb(kind: string, listsChanges: boolean): string;
  /** An enum value's label by its copy key `<entity>.<field>.<value>`; null when the key is missing. */
  enumLabel(key: string): string | null;
  /** A member's name by user id; undefined for someone no longer in the workspace. */
  person(id: string): string | undefined;
  /** The name shown for someone no longer in the workspace. */
  formerMember: string;
  yes: string;
  no: string;
  /** A change whose earlier value the log does not hold: "Status: Done". */
  setTo(field: string, value: string): string;
  /** An empty value in a change that has no earlier value. */
  empty: string;
  /** The locale dates and numbers read in. */
  locale: string;
  /** The IANA time zone dates read in; the viewer's own when absent. */
  timeZone?: string;
}

/** The record history's own phrases for the kinds it does not read by their action's verb. */
export interface RecordVerbWords {
  /** "created this". */
  created: string;
  /** "deleted this". */
  removed: string;
  /** An update above the fields it changed: "changed". */
  changed: string;
  /** An update whose changed fields are not shown: "made changes". */
  updated: string;
  /** An action's verb phrase with the record as its object: "sent" reads "sent this". */
  acted(verb: string): string;
}

/**
 * The phrase after the actor in a record's own history. An action's verb phrase is written to sit between a person
 * and a record ("added a line to"), and on the record's page that record is the object, so it always reads with
 * one; a create, a remove and an update read by the history's own phrases.
 */
export function recordVerb(
  operation: "create" | "update" | "remove" | undefined,
  actionVerb: string | undefined,
  listsChanges: boolean,
  words: RecordVerbWords,
): string {
  if (operation === "create") return words.created;
  if (operation === "remove") return words.removed;
  if (operation !== "update" && actionVerb) return words.acted(actionVerb);
  return listsChanges ? words.changed : words.updated;
}

/**
 * Each audit kind's badge from the registry's badges, named by `name` (the kind's label, "Item completed"); a kind
 * the registry does not list has none.
 */
export function kindBadges(
  badges: Readonly<Record<string, { icon: IconId; tone: ActivityTone }>>,
  name: (kind: string) => string | undefined,
): (kind: string) => ActivityFeedEntry["kind"] | undefined {
  return (kind) => {
    const badge = badges[kind];
    if (!badge) return undefined;
    const label = name(kind);
    return { icon: badge.icon, tone: badge.tone, ...(label ? { label } : {}) };
  };
}

/**
 * A field value as the activity shows it, never a raw id or enum value: an enum by its label, a person by name.
 * Null for an empty value; undefined when the value cannot be shown (an enum value without a label), so the change
 * is left out rather than shown wrong.
 */
export function valueText(
  entity: string,
  field: string,
  spec: ActivityField,
  value: unknown,
  words: ActivityWords,
): string | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  if (spec.format) return spec.format(value);
  switch (spec.kind ?? "text") {
    case "enum":
      return words.enumLabel(`${entity}.${field}.${String(value)}`) ?? undefined;
    case "person":
      return typeof value === "string" ? (words.person(value) ?? words.formerMember) : undefined;
    case "datetime": {
      const at = new Date(String(value));
      return Number.isNaN(at.getTime())
        ? undefined
        : new Intl.DateTimeFormat(words.locale, {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: words.timeZone,
          }).format(at);
    }
    case "boolean":
      return value === true ? words.yes : value === false ? words.no : undefined;
    case "tags":
      return Array.isArray(value)
        ? value.length
          ? value.map(String).join(", ")
          : null
        : undefined;
    case "number":
      return typeof value === "number" ? value.toLocaleString(words.locale) : undefined;
    case "text":
      return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
  }
}

/**
 * A record's events as activity feed entries: the actor and the kind's phrase, the listed fields' changes from
 * their earlier value to the new one, and, when the log holds no earlier value, the new value on its own line.
 * `badge` gives each kind its icon, tone and accessible name; a kind it does not know has none.
 */
export function activityEntries(
  events: readonly RecordActivityEvent[],
  options: {
    entity: string;
    fields: Readonly<Record<string, ActivityField>>;
    badge(kind: string): ActivityFeedEntry["kind"] | undefined;
    words: ActivityWords;
  },
): ActivityFeedEntry[] {
  const { entity, fields, badge, words } = options;
  return events.map((e) => {
    const changes: NonNullable<ActivityFeedEntry["changes"]>[number][] = [];
    const newValues: string[] = [];
    // The page's field order, so every entry lists its changes the same way.
    for (const [field, spec] of Object.entries(fields)) {
      const change = e.changes.find((c) => c.field === field);
      if (!change) continue;
      const to = valueText(entity, field, spec, change.to, words);
      if (to === undefined) continue;
      if (!("from" in change)) {
        newValues.push(words.setTo(spec.label, to ?? words.empty));
        continue;
      }
      const from = valueText(entity, field, spec, change.from, words);
      if (from === undefined || from === to) continue;
      changes.push({ field: spec.label, from, to });
    }
    const listed = changes.length > 0 || newValues.length > 0;
    const kind = badge(e.kind);
    return {
      id: e.id,
      actor: e.actor,
      summary: words.verb(e.kind, listed),
      at: e.createdAt,
      ...(kind ? { kind } : {}),
      ...(changes.length ? { changes } : {}),
      ...(newValues.length ? { detail: newValues.join(" · ") } : {}),
    };
  });
}
