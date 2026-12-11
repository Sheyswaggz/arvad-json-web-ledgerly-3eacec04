import { createContext, useContext, type ReactNode } from "react";
import type { ActionEntry, Path } from "../../api/registry-types";
import type { ScreenRegistry } from "./registry";

/**
 * Everything a section reaches the app through: the screen's registry, the person's permissions and actions, the
 * router, the URL state and the API. ScreenHost builds it from the app frame; a component test builds it from
 * fixtures (`screenTestHost`), so a section renders without the frame, the router or a server.
 */
export interface ScreenHostValue {
  registry: ScreenRegistry;
  /** The screen in view. */
  screen: string;
  /** The signed-in person's name, for the home page's greeting. */
  person: { name: string };
  /** The signed-in person's permissions. */
  permissions: readonly string[];
  /** The registry entry of an owner's action, and whether this person may run it, and running it. */
  actions: {
    entry(id: string): ActionEntry | undefined;
    allowed(id: string): boolean;
    run(id: string): void;
  };
  /** Opens an app path (`/crm/deals/$dealId` with its params). */
  navigate(to: string, params?: Readonly<Record<string, string>>): void;
  /** The screen's search params by their full key (`s2.sort`), and a write that replaces the history entry. */
  search: {
    read(key: string): unknown;
    write(key: string, value: unknown): void;
  };
  /** Calls a procedure by its path. */
  call(path: Path, input?: unknown): Promise<unknown>;
  /** The workspace's people by user id. */
  people: ReadonlyMap<string, string>;
  /** The screen is the app's home page (the dashboard contract's first screen). */
  home: boolean;
  /** What each section of this screen settled to last time this person opened it, so its loading pass draws that. */
  layout: ScreenLayout;
}

/** What a section settled to once loaded: drawn, its designed empty state, or nothing. */
export type Settled = "shown" | "empty" | "hidden";

/**
 * A screen's remembered layout by slot key (`s2.rows`, `s2.history`). `seeded` is the demo, whose seeded data a
 * first visit expects; production expects a new workspace's empty answers.
 */
export interface ScreenLayout {
  seeded: boolean;
  read(key: string): string | undefined;
  write(key: string, value: string): void;
}

const HostContext = createContext<ScreenHostValue | null>(null);

/** The host of the screen in view; only sections and the host's own parts read it. */
export function useScreenHost(): ScreenHostValue {
  const host = useContext(HostContext);
  if (!host) throw new Error("A section renders inside ScreenHost or ScreenProvider");
  return host;
}

/** Provides a screen's host to the sections below it. */
export function ScreenProvider({
  value,
  children,
}: {
  value: ScreenHostValue;
  children: ReactNode;
}) {
  return <HostContext.Provider value={value}>{children}</HostContext.Provider>;
}

/** Whether a section shows anything: `pending` while it loads, then shown or hidden. */
export type Presence = "pending" | "shown" | "hidden";

/** One section's place on the screen, so its frames (a segmented section's and its body's) say whether it shows. */
export interface SlotValue {
  index: number;
  /** A frame's presence, by the frame's own id; a frame that unmounts reports null. */
  report(frame: string, presence: Presence | null): void;
}

const SlotContext = createContext<SlotValue | null>(null);

/** The slot of the section rendering; null outside a screen (a component's own test without a slot). */
export function useSectionSlot(): SlotValue | null {
  return useContext(SlotContext);
}

export function SlotProvider({ value, children }: { value: SlotValue; children: ReactNode }) {
  return <SlotContext.Provider value={value}>{children}</SlotContext.Provider>;
}

/** Whether the person holds a permission; none needed, everyone does. */
export const holds = (permissions: readonly string[], permission: string | undefined) =>
  !permission || permissions.includes(permission);
