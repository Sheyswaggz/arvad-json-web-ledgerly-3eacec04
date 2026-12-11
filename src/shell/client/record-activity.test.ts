import { describe, expect, it } from "vitest";
import {
  activityEntries,
  kindBadges,
  recordVerb,
  valueText,
  type ActivityField,
  type ActivityWords,
  type RecordActivityEvent,
} from "./record-activity";

const LABELS: Record<string, string> = {
  "m.task.status.open": "Open",
  "m.task.status.done": "Done",
};
const words: ActivityWords = {
  verb: (kind, listed) => `${kind.split(".").at(-1)}${listed ? "+" : ""}`,
  enumLabel: (key) => LABELS[key] ?? null,
  person: (id) => (id === "u-ada" ? "Ada Okafor" : undefined),
  formerMember: "Former member",
  yes: "Yes",
  no: "No",
  setTo: (field, value) => `${field}: ${value}`,
  empty: "None",
  locale: "en-US",
  timeZone: "UTC",
};
const FIELDS: Record<string, ActivityField> = {
  status: { label: "Status", kind: "enum" },
  owner: { label: "Owner", kind: "person" },
  due: { label: "Due", kind: "datetime" },
  urgent: { label: "Urgent", kind: "boolean" },
  tags: { label: "Tags", kind: "tags" },
  price: {
    label: "Price",
    format: (v) => (typeof v === "number" ? `USD ${v.toFixed(2)}` : null),
  },
};
// The registry's badges and kind labels, as the compiler writes them for a create, an update and an action.
const BADGES = {
  "m.task.created": { icon: "plus", tone: "primary" },
  "m.task.updated": { icon: "edit", tone: "neutral" },
  "m.task.completed": { icon: "check-circle", tone: "success" },
} as const;
const KIND_NAMES: Record<string, string> = {
  "m.task.created": "Task created",
  "m.task.updated": "Task updated",
  "m.task.completed": "Task completed",
};
const badge = kindBadges(BADGES, (kind) => KIND_NAMES[kind]);
const entriesOf = (events: RecordActivityEvent[]) =>
  activityEntries(events, {
    entity: "m.task",
    fields: FIELDS,
    badge,
    words,
  });
const event = (
  changes: RecordActivityEvent["changes"],
  kind = "m.task.updated",
): RecordActivityEvent => ({
  id: "e1",
  kind,
  actor: "Ada Okafor",
  createdAt: "2026-03-02T10:00:00.000Z",
  changes,
});

describe("valueText", () => {
  it("reads an enum value by its label, a person by name, and never shows either raw", () => {
    expect(valueText("m.task", "status", FIELDS.status!, "done", words)).toBe("Done");
    expect(valueText("m.task", "status", FIELDS.status!, "lost", words)).toBeUndefined();
    expect(valueText("m.task", "owner", FIELDS.owner!, "u-ada", words)).toBe("Ada Okafor");
    expect(valueText("m.task", "owner", FIELDS.owner!, "u-gone", words)).toBe("Former member");
  });

  it("reads dates, switches, tags and empty values in words", () => {
    expect(valueText("m.task", "due", FIELDS.due!, "2026-03-04T15:30:00.000Z", words)).toBe(
      "Mar 4, 2026, 3:30 PM",
    );
    expect(valueText("m.task", "due", FIELDS.due!, "soon", words)).toBeUndefined();
    expect(valueText("m.task", "urgent", FIELDS.urgent!, false, words)).toBe("No");
    expect(valueText("m.task", "tags", FIELDS.tags!, ["a", "b"], words)).toBe("a, b");
    expect(valueText("m.task", "tags", FIELDS.tags!, [], words)).toBeNull();
    expect(valueText("m.task", "owner", FIELDS.owner!, null, words)).toBeNull();
    expect(valueText("m.task", "price", FIELDS.price!, 12.5, words)).toBe("USD 12.50");
    expect(
      valueText("m.task", "note", { label: "Note" }, { html: "<p>x</p>" }, words),
    ).toBeUndefined();
  });
});

describe("activityEntries", () => {
  it("lists each shown change from its earlier to its new value, in the page's field order", () => {
    const [entry] = entriesOf([
      event([
        { field: "owner", from: null, to: "u-ada" },
        { field: "status", from: "open", to: "done" },
      ]),
    ]);
    expect(entry).toMatchObject({
      actor: "Ada Okafor",
      summary: "updated+",
      at: "2026-03-02T10:00:00.000Z",
      kind: { icon: "edit" },
    });
    expect(entry!.changes).toEqual([
      { field: "Status", from: "Open", to: "Done" },
      { field: "Owner", from: null, to: "Ada Okafor" },
    ]);
    expect(entry!.detail).toBeUndefined();
  });

  it("shows a change without an earlier value as its new value alone", () => {
    const [entry] = entriesOf([
      event([
        { field: "status", to: "done" },
        { field: "owner", to: null },
      ]),
    ]);
    expect(entry!.changes).toBeUndefined();
    expect(entry!.detail).toBe("Status: Done · Owner: None");
  });

  it("leaves out fields the page does not list, values it cannot show, and changes that read the same", () => {
    const [entry] = entriesOf([
      event([
        { field: "notes", from: "<p>a</p>", to: "<p>b</p>" },
        { field: "status", from: "open", to: "lost" },
        { field: "owner", from: "u-gone", to: "u-left" },
      ]),
    ]);
    expect(entry).toMatchObject({ summary: "updated" });
    expect(entry!.changes).toBeUndefined();
    expect(entry!.detail).toBeUndefined();
  });

  it("marks every kind with its badge, named by the kind's label, and a kind the registry lacks with none", () => {
    const [created, completed, other] = entriesOf([
      event([], "m.task.created"),
      event([{ field: "status", from: "open", to: "done" }], "m.task.completed"),
      event([], "m.task.archived"),
    ]);
    expect(created).toMatchObject({
      summary: "created",
      kind: { icon: "plus", tone: "primary", label: "Task created" },
    });
    expect(completed!.kind).toEqual({
      icon: "check-circle",
      tone: "success",
      label: "Task completed",
    });
    expect(completed!.changes).toEqual([{ field: "Status", from: "Open", to: "Done" }]);
    expect(other!.kind).toBeUndefined();
  });

  it("leaves a badge without a name decorative when the kind has no label", () => {
    expect(kindBadges(BADGES, () => undefined)("m.task.completed")).toEqual({
      icon: "check-circle",
      tone: "success",
    });
  });
});

describe("recordVerb", () => {
  const phrases = {
    created: "created this",
    removed: "deleted this",
    changed: "changed",
    updated: "made changes",
    acted: (verb: string) => `${verb} this`,
  };

  it("gives every action's verb phrase the record as its object, a preposition at its end included", () => {
    expect(recordVerb(undefined, "added a line to", false, phrases)).toBe("added a line to this");
    expect(recordVerb(undefined, "requested payment for", true, phrases)).toBe(
      "requested payment for this",
    );
    expect(recordVerb(undefined, "sent", false, phrases)).toBe("sent this");
  });

  it("reads a create, a remove and an update by the history's own phrases", () => {
    expect(recordVerb("create", "created", false, phrases)).toBe("created this");
    expect(recordVerb("remove", "deleted", false, phrases)).toBe("deleted this");
    expect(recordVerb("update", "updated", true, phrases)).toBe("changed");
    expect(recordVerb("update", "updated", false, phrases)).toBe("made changes");
  });

  it("reads a kind without a verb phrase as an update", () => {
    expect(recordVerb(undefined, undefined, true, phrases)).toBe("changed");
    expect(recordVerb(undefined, undefined, false, phrases)).toBe("made changes");
  });
});
