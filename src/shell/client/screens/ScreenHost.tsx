import { Container, EmptyState, Stack } from "@app/ds";
import { useNavigate, useRouteContext, useSearch } from "@tanstack/react-router";
import { Suspense, useCallback, useMemo, useState, type ReactNode } from "react";
import { emptyIllustration } from "../../../generated/illustrations";
import { ACTIONS } from "../../../generated/registry";
import { Loading } from "../../kit/Loading";
import { PageHeader } from "../../kit/PageHeader";
import { useActions } from "../actions";
import { appNow } from "../clock";
import { t, type MessageKey } from "../i18n";
import { usePeople } from "../people";
import { callPath } from "../rpc";
import { BlockRenderer } from "./BlockRenderer";
import {
  ScreenProvider,
  SlotProvider,
  useScreenHost,
  type Presence,
  type ScreenHostValue,
  type ScreenLayout,
} from "./context";
import { placeRegions, type PlacedRegion } from "./layout";
import type { ScreenRegistry, SectionComponent, SectionProps } from "./registry";
import type { RegionId, ScreenSpec, Section } from "./spec";
import { CollectionTemplate, FeedTemplate, OverviewTemplate, type RegionViews } from "./templates";
import "./screens.css";

/**
 * One section through its component, with no slot of its own: a segmented section draws its body with it, passing
 * its own index so the body's URL state sits beside its choice. A component whose code is still loading suspends to
 * the screen's own boundary, so every section mounts at once in its own loading layout.
 */
export function RenderSection({ spec, index, screen }: SectionProps<Section>): ReactNode {
  const { registry } = useScreenHost();
  const Component = registry.sections[spec.type] as SectionComponent | undefined;
  if (!Component) throw new Error(`The ${spec.type} component is not part of this app`);
  const Section = Component as unknown as (props: SectionProps<Section>) => ReactNode;
  return <Section spec={spec} index={index} screen={screen} />;
}

/** A screen's remembered layout in local storage; storage that refuses (private mode, quota) remembers nothing. */
export function storedLayout(key: string, seeded: boolean): ScreenLayout {
  const saved = (): Record<string, string> => {
    try {
      const value = JSON.parse(window.localStorage.getItem(key) ?? "null") as unknown;
      return value && typeof value === "object" ? (value as Record<string, string>) : {};
    } catch {
      return {};
    }
  };
  return {
    seeded,
    read: (slot) => saved()[slot],
    write: (slot, value) => {
      const all = saved();
      if (all[slot] === value) return;
      try {
        window.localStorage.setItem(key, JSON.stringify({ ...all, [slot]: value }));
      } catch {
        // Storage refused: the next visit draws the default layout.
      }
    },
  };
}

/** What a slot's frames report, folded: shown when any frame shows, pending while any loads, else hidden. */
export function slotPresence(frames: ReadonlyMap<string, Presence> | undefined): Presence {
  if (!frames || frames.size === 0) return "shown";
  const all = [...frames.values()];
  if (all.includes("shown")) return "shown";
  if (all.includes("pending")) return "pending";
  return "hidden";
}

function SectionSlot({
  section,
  index,
  screen,
  report,
}: {
  section: Section;
  index: number;
  screen: string;
  report: (index: number, frame: string, presence: Presence | null) => void;
}) {
  const slot = useMemo(
    () => ({
      index,
      report: (frame: string, presence: Presence | null) => report(index, frame, presence),
    }),
    [index, report],
  );
  return (
    <div className="screen-slot" data-block={`section:${section.type}`} data-section={index}>
      <SlotProvider value={slot}>
        <RenderSection spec={section} index={index} screen={screen} />
      </SlotProvider>
    </div>
  );
}

function RegionView({
  placed,
  screen,
  report,
}: {
  placed: PlacedRegion;
  screen: string;
  report: (index: number, frame: string, presence: Presence | null) => void;
}) {
  const { region, first } = placed;
  return (
    <div className="screen-region" data-region={placed.id}>
      {region.holds === "block" ? (
        <div className="screen-slot" data-block="block">
          <BlockRenderer nodes={region.block} />
        </div>
      ) : (
        region.sections.map((section, i) => (
          <SectionSlot
            key={first + i}
            section={section}
            index={first + i}
            screen={screen}
            report={report}
          />
        ))
      )}
    </div>
  );
}

const TEMPLATES = {
  overview: OverviewTemplate,
  collection: CollectionTemplate,
  feed: FeedTemplate,
} as const;

function greeting(name: string) {
  const hour = appNow().getHours();
  const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return t(`shell.dashboard.greeting.${part}` as MessageKey, {
    name: name.split(" ")[0] ?? name,
  });
}

/**
 * A custom screen inside its host: the page header (one h1 from its title, or the greeting with the date on the home
 * page, its description, one primary and at most one secondary action the person may run), then its template's
 * regions. A section with nothing to show leaves no gap, and a region with no section showing is not drawn. On the
 * home page a section shows only with data, and a workspace where none has any gets the first-run state.
 */
export function ScreenView({
  screen,
  host,
}: {
  screen: ScreenSpec;
  host: ScreenHostValue;
}): ReactNode {
  const [frames, setFrames] = useState<ReadonlyMap<number, ReadonlyMap<string, Presence>>>(
    new Map(),
  );
  const report = useCallback((index: number, frame: string, presence: Presence | null) => {
    setFrames((all) => {
      const current = all.get(index);
      if ((current?.get(frame) ?? null) === presence) return all;
      const slot = new Map(current);
      if (presence === null) slot.delete(frame);
      else slot.set(frame, presence);
      return new Map(all).set(index, slot);
    });
  }, []);
  const placed = placeRegions(screen);
  const header = (id: string) =>
    id !== "none" && host.actions.allowed(id) && host.actions.entry(id)
      ? {
          label: t(host.actions.entry(id)!.label as MessageKey),
          onPress: () => host.actions.run(id),
        }
      : undefined;
  const primary = header(screen.header.primary);
  const secondary = primary ? header(screen.header.secondary) : undefined;
  const indexes = placed.flatMap((p) =>
    p.region.holds === "sections" ? p.region.sections.map((_, i) => p.first + i) : [],
  );
  const nothingYet =
    host.home &&
    placed.every((p) => p.region.holds === "sections") &&
    indexes.length > 0 &&
    indexes.every((i) => frames.get(i)?.size && slotPresence(frames.get(i)) === "hidden");
  // A section that draws nothing while it loads still leaves the screen busy.
  const pending = indexes.some((i) => slotPresence(frames.get(i)) === "pending");
  const regions: RegionViews = Object.fromEntries(
    placed.map((p) => [
      p.id,
      <RegionView key={p.id} placed={p} screen={screen.id} report={report} />,
    ]),
  ) as Partial<Record<RegionId, ReactNode>>;
  const Template = TEMPLATES[screen.template];
  const description = host.home
    ? appNow().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    : screen.description === "none"
      ? undefined
      : t(screen.description as MessageKey);
  return (
    <ScreenProvider value={host}>
      <Container width="app" spacing="section">
        <Stack gap="xl">
          <PageHeader
            title={host.home ? greeting(host.person.name) : t(screen.title as MessageKey)}
            description={description}
            primary={primary}
            secondary={secondary}
          />
          {nothingYet && (
            <EmptyState
              headingLevel={2}
              title={t("shell.dashboard.emptyTitle")}
              illustration={emptyIllustration("first-run", "scene")}
            >
              {t("shell.dashboard.emptyBody")}
            </EmptyState>
          )}
          <div
            className="screen-body"
            data-screen={screen.id}
            hidden={nothingYet || undefined}
            aria-busy={pending || undefined}
          >
            <Suspense
              fallback={
                // Nothing drawn while the sections' code loads: a skeleton here would not match the section's own
                // loading layout. The held height keeps what follows the screen below the fold until they mount.
                <Loading label={t("shell.screen.loading")} className="screen-code-pending">
                  {null}
                </Loading>
              }
            >
              <Template regions={regions} />
            </Suspense>
          </div>
        </Stack>
      </Container>
    </ScreenProvider>
  );
}

/**
 * The host of a custom screen route: builds the sections' host from the app frame (the person, their actions, the
 * router and its search params, the API) and draws the screen.
 */
export function ScreenHost({
  screen,
  registry,
}: {
  screen: ScreenSpec;
  registry: ScreenRegistry;
}): ReactNode {
  const { me, runtime } = useRouteContext({ from: "/_app" });
  const actions = useActions();
  const people = usePeople();
  const navigate = useNavigate();
  const params = useSearch({ strict: false }) as Record<string, unknown>;
  const host = useMemo<ScreenHostValue>(
    () => ({
      registry,
      screen: screen.id,
      person: { name: me.user.name },
      permissions: me.permissions,
      actions: {
        entry: (id) => ACTIONS[id],
        allowed: actions.allowed,
        run: actions.run,
      },
      navigate: (to, routeParams) => void navigate({ to, params: routeParams } as never),
      search: {
        read: (key) => params[key],
        write: (key, value) =>
          void navigate({
            to: ".",
            search: (prev: Record<string, unknown>) => ({
              ...prev,
              [key]: value,
            }),
            replace: true,
            resetScroll: false,
          } as never),
      },
      call: (path, input) => callPath(path, input),
      people,
      home: registry.home === screen.id,
      layout: storedLayout(
        `shell.screen.layout:${runtime.mode}:${me.workspaceId}:${me.user.id}:${screen.id}`,
        runtime.mode === "demo",
      ),
    }),
    [registry, screen.id, me, runtime.mode, actions, navigate, params, people],
  );
  return <ScreenView screen={screen} host={host} />;
}
