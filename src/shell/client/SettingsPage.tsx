import {
  SettingsTemplate,
  showToast,
  type SettingsTemplateRow,
  type SettingsTemplateSection,
} from "@app/ds";
import { extensions } from "../../custom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouteContext, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { AUTH, SHELL_FACETS } from "../../generated/config";
import { NAV, NOTIFICATION_KINDS, SETTINGS } from "../../generated/registry";
import type { SettingDef } from "../api/registry-types";
import { can, canSee } from "./guards";
import { has, t, type MessageKey } from "./i18n";
import { client, familyKey, queryKeyOf } from "./rpc";
import { roleLabel } from "./roles";
import { afterAuthChange } from "./auth-change";
import { authClient } from "./runtime";
import { useExists } from "./modes";
import { behindMore } from "./nav-sections";
import { characterShortcutsOn, setCharacterShortcuts } from "./shortcuts";

const label = (key: string) => t(key as MessageKey);

/**
 * Settings, grouped by what people are trying to do (the template's guide): the account; each present
 * module's personal preferences; notifications per kind and channel (with the inbox); the workspace's
 * settings for people who may change them. Each change saves as it is made. The template adds
 * appearance, motion and sound, and account deletion when sign-up is on.
 */
export function SettingsPage() {
  const { me } = useRouteContext({ from: "/_app" });
  const router = useRouter();
  const queryClient = useQueryClient();
  const exists = useExists();
  const prefs = useQuery({
    queryKey: queryKeyOf(["shell", "preferences", "list"]),
    queryFn: () => client.shell.preferences.list(),
  });
  // src/custom/ sections: every extension's hook runs on every render, before any other work; access decides display.
  const custom = (extensions.settings ?? []).map((e) => ({ e, section: e.useSection() }));
  const save = useMutation({
    mutationFn: (v: { key: string; value: string | boolean }) => client.shell.preferences.set(v),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: familyKey(["shell", "preferences"]) }),
  });
  // Single-key shortcuts are this browser's choice (WCAG 2.1.4), so the switch saves on the device, not the server.
  const [characters, setCharacters] = useState(characterShortcutsOn);
  const value = (key: string, fallback: string | boolean) =>
    (prefs.data?.[key] as string | boolean | undefined) ?? fallback;
  // Until the saved values arrive a control would show its default and then flip: the template keeps each row's
  // label and draws its value as a skeleton.
  const loading = prefs.isPending;

  const rowOf = (s: SettingDef): SettingsTemplateRow | null => {
    const p = s.preference;
    if (!p) return null;
    if (s.kind === "toggle")
      return {
        id: s.id,
        kind: "switch",
        label: label(s.label),
        isSelected: value(p.key, p.default) === true,
        onChange: (on) => save.mutate({ key: p.key, value: on }),
      };
    if (s.kind === "select" && p.options)
      return {
        id: s.id,
        kind: "select",
        label: label(s.label),
        options: p.options.map((o) => ({
          value: o,
          label: has(`${s.id}.${o}`) ? t(`${s.id}.${o}` as MessageKey) : o,
        })),
        value: String(value(p.key, p.default)),
        onChange: (v) => save.mutate({ key: p.key, value: v }),
      };
    return null;
  };
  const rows = (list: readonly SettingDef[]) =>
    list
      .filter((s) => can(me, s.permission))
      .map(rowOf)
      .filter((r): r is SettingsTemplateRow => r !== null);
  const workspace = me.workspaces.find((w) => w.id === me.workspaceId);

  const sections: SettingsTemplateSection[] = [
    {
      id: "account",
      title: t("shell.settings.account"),
      rows: [
        {
          id: "name",
          kind: "text",
          label: t("shell.settings.name"),
          value: me.user.name,
        },
        {
          id: "email",
          kind: "text",
          label: t("shell.settings.email"),
          value: me.user.email,
        },
        ...(workspace
          ? [
              {
                id: "role",
                kind: "text" as const,
                label: t("shell.settings.role"),
                value: `${roleLabel(me.role)} · ${workspace.name}`,
              },
            ]
          : []),
      ],
    },
  ];
  const personal = rows(SETTINGS.user);
  if (personal.length)
    sections.push({
      id: "preferences",
      title: t("shell.settings.preferences"),
      rows: personal,
    });
  const customOf = (scope: "user" | "workspace") =>
    custom
      .filter(({ e }) => e.scope === scope && can(me, e.permission))
      .map(({ e, section }) => ({ id: `custom.${e.id}`, ...section }));
  sections.push(...customOf("user"));
  sections.push({
    id: "keyboard",
    title: t("shell.settings.keyboard"),
    rows: [
      {
        id: "shell.characterShortcuts",
        kind: "switch",
        label: t("shell.settings.characterShortcuts"),
        description: t("shell.settings.characterShortcutsHelp"),
        isSelected: characters,
        onChange: (on) => {
          setCharacterShortcuts(on);
          setCharacters(on);
        },
      },
    ],
  });
  if (SHELL_FACETS.inbox && NOTIFICATION_KINDS.length)
    sections.push({
      id: "notifications",
      title: t("shell.nav.inbox"),
      description: t("shell.settings.notificationsHelp"),
      rows: NOTIFICATION_KINDS.flatMap((k) =>
        k.channels.map((channel) => {
          const key = `notify.${k.id}.${channel}`;
          const rowLabel = `${t(k.label as MessageKey)} · ${t(`shell.settings.kind.${channel}` as MessageKey)}`;
          return {
            id: key,
            kind: "switch" as const,
            label: rowLabel,
            isSelected: value(key, true) === true,
            onChange: (on: boolean) => save.mutate({ key, value: on }),
          };
        }),
      ),
    });
  const team = rows(SETTINGS.workspace);
  if (team.length)
    sections.push({
      id: "workspace",
      title: t("shell.settings.workspace"),
      description: workspace?.name,
      rows: team,
    });
  sections.push(...customOf("workspace"));
  // In an app of several owners the sidebar leaves the workspace's own pages here and in the account menu.
  const pages = (NAV.find((s) => s.id === "shell.nav")?.items ?? []).filter(
    (i) => i.secondary && i.to !== "/settings" && canSee(me, i),
  );
  if (pages.length)
    sections.push({
      id: "pages",
      title: t("shell.settings.pages"),
      rows: pages.map((i) => ({
        id: i.id,
        kind: "text",
        label: label(i.label),
        value: "",
        actionLabel: t("shell.settings.open"),
        onAction: () => void router.navigate({ to: i.to }),
      })),
    });
  // An owner whose pages do not all fit as sidebar children keeps the rest behind its More child, and lists them here.
  for (const owner of NAV.filter((s) => s.entry)) {
    const behind = behindMore(owner.items.filter((i) => canSee(me, i) && exists(i.to)));
    if (behind.length)
      sections.push({
        id: `pages.${owner.id}`,
        title: label(owner.entry!.label),
        rows: behind.map((i) => ({
          id: i.id,
          kind: "text",
          label: label(i.label),
          value: "",
          actionLabel: t("shell.settings.open"),
          onAction: () => void router.navigate({ to: i.to }),
        })),
      });
  }
  const admin = rows(SETTINGS.admin);
  if (admin.length)
    sections.push({
      id: "admin",
      title: t("shell.settings.admin"),
      rows: admin,
    });

  // The server refuses with the reason when deleting would leave a workspace without its owner or a record naming
  // nobody; after a deletion the person is signed out.
  const deleteAccount = async () => {
    const result = await authClient.deleteUser();
    if (result.error) {
      const reasons: Record<string, MessageKey> = {
        "owner-of-shared-workspace": "shell.settings.deleteOwner",
        "still-named-on-records": "shell.settings.deleteNamed",
      };
      return showToast({
        tone: "danger",
        title: t(reasons[result.error.message ?? ""] ?? "shell.settings.deleteFailed"),
      });
    }
    await afterAuthChange(queryClient, router);
    await router.navigate({ to: "/sign-in", search: { next: "" } });
  };
  return (
    <SettingsTemplate
      title={t("shell.settings.title")}
      sections={sections}
      state={loading ? "loading" : "ready"}
      labels={{
        preferences: t("shell.settings.display"),
        account: t("shell.settings.close"),
        deleteHelp: t("shell.settings.deleteHelp"),
        deleteBody: t("shell.settings.deleteBody"),
        loading: t("shell.settings.loading"),
      }}
      onDeleteAccount={AUTH.signUp !== "off" ? () => void deleteAccount() : undefined}
    />
  );
}
