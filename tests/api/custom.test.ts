// src/custom/ copy and notification kinds: the copy meets the checks module copy meets and reads through t(); each
// kind joins the registries the inbox, the settings, the server's preferences and the digest read.
import { describe, expect, it } from "vitest";
import { copy } from "../../src/custom/copy";
import { notificationKinds } from "../../src/custom/notifications";
import { PREFERENCES } from "../../src/generated/config";
import { NOTIFICATION_KINDS } from "../../src/generated/registry";
import { NOTIFICATION_MESSAGES } from "../../src/generated/server-registry";
import type { CustomCopyEntry, NotificationKindExtension } from "../../src/shell/api/extensions";
import { copyProblems, kindProblems } from "../../src/shell/client/custom-checks";
import { t, type MessageKey } from "../../src/shell/client/i18n";

const entries: Readonly<Record<string, CustomCopyEntry>> = copy;
const kinds: readonly NotificationKindExtension[] = notificationKinds;

describe("src/custom/ copy and notification kinds", () => {
  it("each copy entry fits its maxLen and lists exactly the params its text uses", () => {
    expect(copyProblems(entries)).toEqual([]);
  });

  it("each copy key reads through t() as its text", () => {
    for (const [key, e] of Object.entries(entries)) expect(t(key as MessageKey)).toBe(e.text);
  });

  it("each kind has its own id and words from src/custom/copy.ts", () => {
    expect(kindProblems(kinds, entries)).toEqual([]);
  });

  it("each kind joins the inbox and settings registry, the server's preferences and the digest's messages", () => {
    for (const k of kinds) {
      expect(NOTIFICATION_KINDS.find((x) => x.id === k.id)).toEqual({
        id: k.id,
        label: k.label,
        message: k.message,
        channels: k.channels,
        ...(k.detail ? { detail: k.detail } : {}),
      });
      for (const channel of k.channels)
        expect(PREFERENCES.settings).toContainEqual({
          key: `notify.${k.id}.${channel}`,
          scope: "user",
          default: k.defaultOn,
        });
      expect(NOTIFICATION_MESSAGES[k.id]).toBe(entries[k.message]!.text);
    }
  });
});

describe("the copy checks", () => {
  const entry = (text: string, params: string[], maxLen = 40): CustomCopyEntry => ({
    text,
    context: "Somewhere",
    maxLen,
    params,
  });

  it("refuse a text over its maxLen", () => {
    expect(copyProblems({ "custom.a": entry("x".repeat(41), []) })).toEqual([
      "custom.a: 41 characters; at most 40",
    ]);
  });

  it("refuse params that differ from the text's", () => {
    expect(copyProblems({ "custom.a": entry("{{title}} is ready", []) })).toHaveLength(1);
    expect(copyProblems({ "custom.a": entry("Ready", ["title"]) })).toHaveLength(1);
    expect(
      copyProblems({
        "custom.a": entry("{{title}} by {{name}}", ["name", "title"]),
      }),
    ).toEqual([]);
  });

  it("refuse a key outside custom.", () => {
    expect(copyProblems({ "shell.nav.inbox": entry("Inbox", []) })).toHaveLength(1);
  });

  it("refuse a kind declared twice or naming copy that is missing", () => {
    const kind: NotificationKindExtension = {
      id: "custom.a",
      label: "custom.a" as never,
      message: "custom.b" as never,
      channels: ["inApp"] as never,
      defaultOn: true,
    };
    expect(kindProblems([kind, kind], { "custom.a": entry("A", []) })).toEqual([
      "custom.a: the message custom.b is not in src/custom/copy.ts",
      "custom.a: the id is declared twice",
      "custom.a: the message custom.b is not in src/custom/copy.ts",
    ]);
  });
});
