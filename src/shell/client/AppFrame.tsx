import {
  AppShell,
  CommandPalette,
  ToastRegion,
  WorkspaceSwitcher,
  type CommandSection,
  type HeaderAction,
  type HeaderActions,
} from "@app/ds";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { Outlet, useLocation, useMatches, useRouter } from "@tanstack/react-router";
import { Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { extensions } from "../../custom";
import { NAV_LAYOUT, SHELL_FACETS } from "../../generated/config";
import {
  ACTIONS,
  API_ACCESS,
  FRAME_BARS,
  HEADER_ACTIONS,
  NAV,
  PALETTE,
} from "../../generated/registry";
import { ActionsHost, useActions } from "./actions";
import { entitled, headerChoice, pageKey } from "./header-actions";
import { compactSections, flatWidths, ownerInView, type PlacedSection } from "./nav-sections";
import { OwnerPages } from "./OwnerPages";
import { DemoBar } from "./DemoBar";
import { setUpgradeAction } from "./errors";
import { can, canSee } from "./guards";
import { t, type MessageKey } from "./i18n";
import type { Me } from "./me";
import { usePushRefresh } from "./push";
import { callPath, currentWorkspace, queryKeyOf, setQueryScope } from "./rpc";
import { roleLabel } from "./roles";
import { afterAuthChange } from "./auth-change";
import { authClient, type RuntimeInfo } from "./runtime";
import { useExists } from "./modes";
import { usePaletteSearch } from "./palette-search";
import { usePaletteState } from "./palette-state";
import { useShortcuts } from "./shortcuts";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { AppIcon, appleKeyboard, chordText, UpgradePrompt } from "../kit";
import "./AppFrame.css";

const label = (key: string) => t(key as MessageKey);
const FLAT_WIDTHS = flatWidths(NAV_LAYOUT);
/** Extension sidebar items already reported as duplicates, so each warns once. */
const warned = new Set<string>();

/** The sidebar's sections for this person: items they may open, each count read from its source. */
function useSections(me: Me): PlacedSection[] {
  const exists = useExists();
  const counted = NAV.flatMap((s) => s.items).filter((i) => i.count && canSee(me, i));
  const counts = useQueries({
    queries: counted.map((i) => ({
      queryKey: queryKeyOf(i.count!),
      queryFn: () => callPath(i.count!) as Promise<{ value: number }>,
    })),
  });
  const value = new Map(counted.map((i, n) => [i.id, counts[n]?.data?.value]));
  const generated = new Set(NAV.flatMap((sec) => sec.items.map((i) => i.to)));
  const duplicate = (e: { id: string; to: string }) => {
    if (!generated.has(e.to)) return false;
    if (!warned.has(e.id))
      console.warn(
        `src/custom: the sidebar item ${e.id} opens ${e.to}, which the sidebar already has; it is left out`,
      );
    warned.add(e.id);
    return true;
  };
  return NAV.map((s) => ({
    id: s.id,
    ...(s.label ? { label: label(s.label) } : {}),
    ...(s.entry
      ? {
          entry: {
            label: label(s.entry.label),
            icon: s.entry.icon,
            href: s.entry.to,
            paths: s.entry.paths,
          },
        }
      : {}),
    items: [
      ...s.items
        .filter((i) => canSee(me, i) && exists(i.to))
        .map((i) => {
          const n = value.get(i.id);
          return {
            id: i.id,
            label: label(i.label),
            href: i.to,
            icon: i.icon,
            ...(i.secondary ? { secondary: true } : {}),
            ...(n !== undefined && n > 0
              ? { count: { value: n, label: `${n} ${label(i.label)}` } }
              : {}),
          };
        }),
      // src/custom/ items join their section after its own; one that opens a page the sidebar already has is left out.
      ...(extensions.sidebar ?? [])
        .filter((e) => e.section === s.id && can(me, e.permission) && !duplicate(e))
        .map((e) => ({ id: `custom.${e.id}`, label: e.label, href: e.to, icon: e.icon })),
    ],
  })).filter((s) => s.items.length);
}

/** The page's header actions: its owner's from the registry, the first two this person may run and their plan holds. */
function useHeaderActions(me: Me): HeaderActions {
  const actions = useActions();
  const page = useMatches({
    select: (matches) => (matches[matches.length - 1]?.fullPath as string | undefined) ?? null,
  });
  const choice = headerChoice(
    HEADER_ACTIONS,
    page,
    (id) => actions.allowed(id) && entitled(ACTIONS[id], API_ACCESS, me.entitlements),
  );
  const entry = (id: string): HeaderAction => ({
    id,
    label: label(ACTIONS[id]!.label),
    icon: <AppIcon id={ACTIONS[id]!.icon} />,
    onAction: () => actions.run(id),
  });
  return {
    ...(choice.primary ? { primary: entry(choice.primary) } : {}),
    ...(choice.secondary ? { secondary: [entry(choice.secondary)] } : {}),
  };
}

function Frame({ runtime, me, children }: { runtime: RuntimeInfo; me: Me; children?: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const actions = useActions();
  // Every query key below starts with whose answers these are; set before the pages under the frame render.
  setQueryScope({ mode: runtime.mode, workspaceId: me.workspaceId, userId: me.user.id });
  useEffect(() => {
    setQueryScope({ mode: runtime.mode, workspaceId: me.workspaceId, userId: me.user.id });
    return () => setQueryScope(null);
  }, [runtime.mode, me.workspaceId, me.user.id]);
  const palette = usePaletteState();
  const setPaletteOpen = palette.setOpen;
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const openPalette = useCallback(() => setPaletteOpen(true), [setPaletteOpen]);
  const openShortcuts = useCallback(() => setShortcutsOpen(true), []);
  usePushRefresh(true);
  useShortcuts(me, openPalette, openShortcuts);
  const sections = useSections(me);
  const page = useMatches({
    select: (matches) => (matches[matches.length - 1]?.fullPath as string | undefined) ?? null,
  });
  const navSections = compactSections(sections, page === null ? null : pageKey(page), pathname, {
    more: t("shell.nav.more"),
    settings: t("shell.nav.settings"),
  });
  const ownerPages = ownerInView(
    sections,
    page === null ? null : pageKey(page),
    pathname,
    t("shell.nav.more"),
  );
  const headerActions = useHeaderActions(me);
  // A refusal for want of a plan offers the plans to people who may change them.
  const managesBilling = SHELL_FACETS.billing && can(me, "shell.billing.manage");
  useEffect(() => {
    setUpgradeAction(managesBilling ? () => void router.navigate({ href: "/billing" }) : null);
    return () => setUpgradeAction(null);
  }, [managesBilling, router]);
  const go = (to: string) => {
    setPaletteOpen(false);
    void router.navigate({ to });
  };
  const found = usePaletteSearch(me, palette.query, (href) => {
    setPaletteOpen(false);
    void router.navigate({ href });
  });
  const apple = appleKeyboard();
  const keyNames = { ctrl: t("shell.keys.ctrl"), shift: t("shell.keys.shift") };
  const paletteSections: CommandSection[] = [
    // Records come first: typing a record's title lists that record before any page or action.
    ...found,
    {
      id: "shell.go",
      title: t("shell.palette.go"),
      items: sections.flatMap((s) =>
        s.items.map((i) => ({ id: `go:${i.id}`, label: i.label, onAction: () => go(i.href) })),
      ),
    },
    ...PALETTE.map((s) => ({
      id: s.section,
      title: label(s.section),
      items: s.actions
        .filter((a) => actions.allowed(a.id))
        .map((a) => ({
          id: a.id,
          label: label(ACTIONS[a.id]!.label),
          ...(a.shortcut ? { shortcut: chordText(a.shortcut, apple, keyNames) } : {}),
          onAction: () => {
            setPaletteOpen(false);
            actions.run(a.id);
          },
        })),
    })).filter((s) => s.items.length),
    {
      id: "custom",
      title: t("shell.palette.more"),
      items: (extensions.palette ?? [])
        .filter((e) => can(me, e.permission))
        .map((e) => ({
          id: `custom.${e.id}`,
          label: e.label,
          onAction: () => {
            setPaletteOpen(false);
            e.run({ navigate: (to) => void router.navigate({ to }) });
          },
        })),
    },
    {
      id: "shell.help",
      title: t("shell.palette.help"),
      items: [
        {
          id: "shell.shortcuts",
          label: t("shell.palette.shortcuts"),
          shortcut: chordText("?", apple, keyNames),
          onAction: () => {
            setPaletteOpen(false);
            setShortcutsOpen(true);
          },
        },
      ],
    },
  ].filter((s) => s.items.length);
  const frameBars = FRAME_BARS.filter((b) => can(me, b.permission));
  return (
    <>
      <AppShell
        template="table"
        currentPath={pathname}
        sections={navSections}
        actions={headerActions}
        user={{ name: me.user.name }}
        workspaceSwitcher={
          SHELL_FACETS.workspaces ? (
            <WorkspaceSwitcher
              workspaces={me.workspaces.map((w) => ({
                id: w.id,
                name: w.name,
                detail: roleLabel(w.role),
              }))}
              value={me.workspaceId}
              onChange={async (id) => {
                if (id === me.workspaceId) return;
                // Every request carries the chosen workspace; cached data from the last one is dropped.
                currentWorkspace.set(id);
                await afterAuthChange(queryClient, router);
                // The root leads to this workspace's home for the person's role there.
                await router.navigate({ href: "/" });
              }}
            />
          ) : undefined
        }
        onAction={async (action) => {
          if (action === "open-search") setPaletteOpen(true);
          if (action === "open-settings") await router.navigate({ to: "/settings" });
          if (action === "sign-out") {
            await authClient.signOut();
            await afterAuthChange(queryClient, router);
            await router.navigate({ to: "/sign-in", search: { next: "" } });
          }
        }}
      >
        <DemoBar runtime={runtime} />
        {ownerPages && children === undefined && <OwnerPages owner={ownerPages} at={FLAT_WIDTHS} />}
        {children ?? <Outlet />}
        {/* Outside the routes, so a bar's state (a playing track) lives on from page to page. */}
        {children === undefined && frameBars.length > 0 && (
          <div className="shell-frame-bars">
            {frameBars.map((b) => (
              <Suspense key={b.id} fallback={null}>
                <b.component />
              </Suspense>
            ))}
          </div>
        )}
      </AppShell>
      <CommandPalette
        isOpen={palette.open}
        onOpenChange={setPaletteOpen}
        query={palette.query}
        onQueryChange={palette.setQuery}
        label={t("shell.palette.label")}
        placeholder={t("shell.palette.placeholder")}
        emptyLabel={(query) => t("shell.palette.empty", { query })}
        sections={paletteSections}
      />
      <ShortcutsDialog isOpen={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <UpgradePrompt />
      <ToastRegion />
    </>
  );
}

/**
 * The signed-in frame: the kit's app shell with the app's sections, the command palette, dialogs and toasts. Its main
 * column draws `children` when given (a route state outside the signed-in layout), else the matched page.
 */
export function AppFrame({
  runtime,
  me,
  children,
}: {
  runtime: RuntimeInfo;
  me: Me;
  children?: ReactNode;
}) {
  return (
    <ActionsHost me={me}>
      <Frame runtime={runtime} me={me}>
        {children}
      </Frame>
    </ActionsHost>
  );
}
