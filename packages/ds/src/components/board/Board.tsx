"use client";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, GridListItem as AriaGridListItem, Group, isTextDropItem, useDragAndDrop, type DropItem } from "react-aria-components";
import { Avatar } from "../avatar/Avatar.js";
import { Badge } from "../badge/Badge.js";
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { GridList } from "../grid-list/GridList.js";
import { gridListSlots } from "../grid-list/variants.js";
import { IconButton } from "../icon-button/IconButton.js";
import { Menu, MenuItem, MenuTrigger } from "../menu/Menu.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { boardAttributes, boardCopy, boardSlots as slots } from "./variants.js";

export interface BoardLane {
  id: string;
  title: string;
}

/** A quiet fact on a card's meta line: a due date, an estimate, a count. */
export interface BoardCardFact {
  label: string;
  /** What the fact is, read by screen readers before it ("Due"). */
  name?: string;
  /** A decorative icon before the label. */
  icon?: ReactNode;
}

/** What is out of the ordinary about a card (urgent, overdue): a tone dot, or an icon, and a word. */
export interface BoardCardEmphasis {
  tone: "danger" | "warning";
  label: string;
  /** Replaces the dot. */
  icon?: ReactNode;
}

export interface BoardCard {
  id: string;
  /** The lane it is in. */
  lane: string;
  title: string;
  /** An optional second line under the title. */
  description?: ReactNode;
  /** At most two quiet facts. Leave out values that are normal: a card says only what someone scans for. */
  meta?: readonly [BoardCardFact] | readonly [BoardCardFact, BoardCardFact];
  /** Only for what needs attention: urgent, overdue. */
  emphasis?: BoardCardEmphasis;
  /** The person the card is assigned to, shown as a small avatar at the end of the meta line. */
  avatar?: { name: string; src?: string };
}

export interface BoardProps {
  /** The board's name; each lane is a list named by its title. */
  "aria-label": string;
  lanes: BoardLane[];
  /** Every card, in order within its lane. */
  cards: BoardCard[];
  /**
   * Moves cards to a lane, before a card there or at its end. The app saves the move and passes the new order back.
   * Leave it out for people who may not move cards: the board is read-only, with no drag, no Move menu and no context menu.
   */
  onMove?: (ids: string[], lane: string, beforeId?: string) => void;
  /** Opens a card's record: the whole card is the press target (pointer, Enter). Cards are not selectable then. */
  onAction?: (id: string) => void;
  /** The lane titles' heading level. Default 2. */
  headingLevel?: 2 | 3 | 4;
  /** loading keeps the lane titles and shows placeholder cards in each lane. */
  state?: "ready" | "loading";
  /** Placeholder cards per lane while loading. Default 2. */
  loadingCards?: number;
  /** What screen readers hear while loading. Default "Loading cards". */
  loadingLabel?: string;
  className?: string;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

async function idsOf(items: DropItem[], type: string) {
  return Promise.all(items.filter(isTextDropItem).map((i) => i.getText(type)));
}

/** Where the pointer hovers precisely (a mouse, a trackpad): the whole card drags there. */
const FINE_POINTER = "(hover: hover) and (pointer: fine)";
/** How long a touch holds still on a card before its Move menu opens (React Aria's long-press threshold). */
const LONG_PRESS_MS = 500;
/** How far a touch may travel and still count as a long press, in CSS pixels. */
const LONG_PRESS_SLOP = 10;

function useFinePointer() {
  return useSyncExternalStore(
    (changed) => {
      const query = matchMedia(FINE_POINTER);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => matchMedia(FINE_POINTER).matches,
    () => false,
  );
}

/** The card that a touch just long-pressed: the press that lifts the finger must not open its record. */
type LongPressed = { current: string | undefined };

function CardFace({ card }: { card: BoardCard }) {
  const facts = card.meta ?? [];
  const hasMeta = facts.length > 0 || card.emphasis !== undefined || card.avatar !== undefined;
  return (
    <div className={slots.card}>
      <div className={cx(gridListSlots.text, slots.cardText)}>
        <span className={gridListSlots.label}>{card.title}</span>
        {card.description && <span className={gridListSlots.description}>{card.description}</span>}
      </div>
      {hasMeta && (
        <div className={cx(gridListSlots.description, slots.cardMeta)}>
          {card.emphasis && (
            <span className={slots.cardEmphasis}>
              {card.emphasis.icon ? <span aria-hidden="true">{card.emphasis.icon}</span> : <Badge kind="dot" tone={card.emphasis.tone} />}
              {card.emphasis.label}
            </span>
          )}
          {facts.slice(0, 2).map((fact, i) => (
            <span key={i} className={slots.cardFact}>
              {fact.icon && (
                <span className={slots.cardFactIcon} aria-hidden="true">
                  {fact.icon}
                </span>
              )}
              {fact.name && <span className="ds-visually-hidden">{`${fact.name} `}</span>}
              {fact.label}
            </span>
          ))}
          {card.avatar && (
            <span className={slots.cardAvatar}>
              <Avatar name={card.avatar.name} src={card.avatar.src} size="sm" />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A card that moves: its Move menu opens from the Move button, from a right-click, when a long press on a touch
 * screen lifts, and (through its lane) from the keyboard's context-menu key or Shift+F10 while the card has focus.
 * The button floats at the card's top end corner over the padding, so it takes no room and covers no text; it
 * shows while the card or the button has keyboard focus and while the menu is open.
 */
function MovableCard({ card, lane, lanes, onMove, menuOpen, onMenuOpenChange, longPressed }: { card: BoardCard; lane: BoardLane; lanes: BoardLane[]; onMove: NonNullable<BoardProps["onMove"]>; menuOpen: boolean; onMenuOpenChange: (open: boolean) => void; longPressed: LongPressed }) {
  const press = useRef<{ timer?: ReturnType<typeof setTimeout>; x: number; y: number } | undefined>(undefined);
  const cancel = () => {
    clearTimeout(press.current?.timer);
    press.current = undefined;
  };
  return (
    <AriaGridListItem
      id={card.id}
      textValue={card.title}
      className={cx(gridListSlots.item, slots.cardItem)}
      onContextMenu={(e) => {
        e.preventDefault();
        // A touch that is still down opens the menu when it lifts (Android sends contextmenu on a long press).
        if (!press.current) onMenuOpenChange(true);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "touch") return;
        longPressed.current = undefined;
        const held = { x: e.clientX, y: e.clientY, timer: setTimeout(() => (longPressed.current = card.id), LONG_PRESS_MS) };
        press.current = held;
      }}
      onPointerMove={(e) => {
        const p = press.current;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > LONG_PRESS_SLOP) cancel();
      }}
      // The menu opens when a long press lifts, so the lifting finger cannot choose the item under it; the
      // press that ends it lands after this and does not open the record.
      onPointerUp={() => {
        cancel();
        if (longPressed.current !== card.id) return;
        onMenuOpenChange(true);
        setTimeout(() => (longPressed.current = undefined), LONG_PRESS_MS);
      }}
      onPointerCancel={() => {
        cancel();
        if (longPressed.current === card.id) onMenuOpenChange(true);
      }}
    >
      <CardFace card={card} />
      <MenuTrigger isOpen={menuOpen} onOpenChange={onMenuOpenChange}>
        <Button className={slots.cardMove} aria-label={fill(boardCopy.move, { card: card.title })} data-ds-state={menuOpen ? "open" : undefined}>
          <MoreHorizontalIcon />
        </Button>
        <Menu placement="bottom end" autoFocus="first" onAction={(key) => onMove([card.id], String(key))}>
          {lanes
            .filter((l) => l.id !== lane.id)
            .map((l) => (
              <MenuItem key={l.id} id={l.id}>
                {fill(boardCopy.moveTo, { lane: l.title })}
              </MenuItem>
            ))}
        </Menu>
      </MenuTrigger>
    </AriaGridListItem>
  );
}

function Lane({ lane, lanes, cards, dragType, headingLevel, onMove, onAction }: { lane: BoardLane; lanes: BoardLane[]; cards: BoardCard[]; dragType: string; headingLevel: 2 | 3 | 4; onMove?: BoardProps["onMove"]; onAction?: BoardProps["onAction"] }) {
  const move: NonNullable<BoardProps["onMove"]> = (ids, to, beforeId) => onMove?.(ids, to, beforeId);
  const titleId = useId();
  const longPressed = useRef<string | undefined>(undefined);
  // The card whose Move menu is open.
  const [menuFor, setMenuFor] = useState<string>();
  // Cards drag where a mouse or trackpad points; on touch screens a long press opens the Move menu instead.
  const draggable = useFinePointer() && onMove !== undefined;
  const after = (key: string) => cards[cards.findIndex((c) => c.id === key) + 1]?.id;
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((k) => ({ [dragType]: String(k), "text/plain": cards.find((c) => c.id === k)?.title ?? "" })),
    acceptedDragTypes: [dragType],
    getDropOperation: () => "move",
    onRootDrop: async (e) => move(await idsOf(e.items, dragType), lane.id),
    onInsert: async (e) => move(await idsOf(e.items, dragType), lane.id, e.target.dropPosition === "before" ? String(e.target.key) : after(String(e.target.key))),
    onReorder: (e) => move([...e.keys].map(String), lane.id, e.target.dropPosition === "before" ? String(e.target.key) : after(String(e.target.key))),
  });
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      className={slots.lane}
      aria-labelledby={titleId}
      // The context-menu key and Shift+F10 on a focused card, or on its Move button, open its Move menu.
      onKeyDownCapture={(e) => {
        if (!onMove || (e.key !== "ContextMenu" && !(e.key === "F10" && e.shiftKey))) return;
        const key = (e.target as HTMLElement).closest<HTMLElement>('[role="row"]')?.dataset.key;
        if (!key) return;
        e.preventDefault();
        setMenuFor(key);
      }}
    >
      <div className={slots.laneHeader}>
        <Heading id={titleId} className={slots.laneTitle}>
          {lane.title}
        </Heading>
        <span className={slots.laneCount}>{cards.length === 1 ? boardCopy.one : fill(boardCopy.count, { count: cards.length })}</span>
      </div>
      {/* Keyed by draggable: React Aria's drag hooks may not come and go on one list. */}
      <GridList
        key={draggable ? "drag" : "still"}
        aria-labelledby={titleId}
        items={cards}
        // React Aria keeps a card's rendered row until the card changes; the open menu and the lanes change it too.
        dependencies={[menuFor, lanes, onMove]}
        selectionMode={onAction ? "none" : "single"}
        onAction={onAction ? (key) => (longPressed.current === String(key) ? (longPressed.current = undefined) : onAction(String(key))) : undefined}
        dragAndDropHooks={draggable ? dragAndDropHooks : undefined}
        renderEmptyState={() => boardCopy.empty}
      >
        {(card) =>
          onMove ? (
            <MovableCard card={card} lane={lane} lanes={lanes} onMove={onMove} menuOpen={menuFor === card.id} onMenuOpenChange={(open) => setMenuFor(open ? card.id : undefined)} longPressed={longPressed} />
          ) : (
            <AriaGridListItem id={card.id} textValue={card.title} className={cx(gridListSlots.item, slots.cardItem)}>
              <CardFace card={card} />
            </AriaGridListItem>
          )
        }
      </GridList>
    </section>
  );
}

/** Which edges of the row of lanes have more lanes past them, kept current on scroll and resize. */
function useLaneScroll(key: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false, rtl: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    // scrollLeft runs negative in right-to-left rows.
    const from = Math.abs(el.scrollLeft);
    const rest = el.scrollWidth - el.clientWidth - from;
    setEdges((e) => {
      const next = { start: from > 1, end: rest > 1, rtl };
      return next.start === e.start && next.end === e.end && next.rtl === e.rtl ? e : next;
    });
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure, key]);
  /** Scrolls by one lane toward the start (-1) or the end (1). */
  const step = (toward: -1 | 1) => {
    const el = ref.current;
    const lane = el?.querySelector(`.${slots.lane}`);
    if (!el || !lane) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: toward * (edges.rtl ? -1 : 1) * (lane.getBoundingClientRect().width + gap), behavior: reduce ? "auto" : "smooth" });
  };
  const fade = edges.start && edges.end ? slots.fadeBoth : edges.start ? slots.fadeStart : edges.end ? slots.fadeEnd : undefined;
  return { ref, edges, step, fade };
}

/** The Scroll back and Scroll forward buttons, at the edges that have more lanes. */
function ScrollButtons({ edges, step }: Pick<ReturnType<typeof useLaneScroll>, "edges" | "step">) {
  const Back = edges.rtl ? ChevronRightIcon : ChevronLeftIcon;
  const Forward = edges.rtl ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <>
      {edges.start && (
        <span className={slots.scrollBack}>
          <IconButton size="sm" label={boardCopy.scrollBack} onPress={() => step(-1)}>
            <Back />
          </IconButton>
        </span>
      )}
      {edges.end && (
        <span className={slots.scrollForward}>
          <IconButton size="sm" label={boardCopy.scrollForward} onPress={() => step(1)}>
            <Forward />
          </IconButton>
        </span>
      )}
    </>
  );
}

/**
 * Cards in lanes. A card shows its title and at most one quiet meta line, and opens its record with
 * onAction. With onMove the whole card drags where a mouse or trackpad points, and its Move menu opens from a
 * right-click, the context-menu key or Shift+F10, a long press on a touch screen, or the Move button that
 * shows while the card has keyboard focus. Without onMove the board is read-only. The row of lanes scrolls
 * sideways when the lanes do not fit. See GUIDE.md.
 */
export function Board({ lanes, cards, onMove, onAction, headingLevel = 2, state = "ready", loadingCards = 2, loadingLabel = boardCopy.loading, className, ...rest }: BoardProps) {
  const { className: root, ...data } = boardAttributes({});
  // One drag type per board, so cards cannot be dropped on another board on the page.
  const dragType = `application/x-board-${useId()}`;
  // Re-measured when the row of lanes is replaced (loading to ready) or lanes come and go.
  const scroll = useLaneScroll(`${state}:${lanes.length}`);
  if (state === "loading") {
    const Heading = `h${headingLevel}` as const;
    return (
      <div role="group" {...rest} {...data} aria-busy="true" className={cx(root, className)}>
        <span className="ds-visually-hidden">{loadingLabel}</span>
        {/* Focusable so the row of lanes still scrolls by keyboard while no card is there to take focus. */}
        <Group ref={scroll.ref} tabIndex={0} aria-label={loadingLabel} className={cx(slots.lanes, scroll.fade)}>
        {lanes.map((lane) => (
          <section key={lane.id} className={slots.lane} aria-label={lane.title}>
            <div className={slots.laneHeader}>
              <Heading className={slots.laneTitle}>{lane.title}</Heading>
            </div>
            <ul className={slots.placeholders} aria-hidden="true">
              {Array.from({ length: Math.max(1, loadingCards) }, (_, i) => (
                <li key={i} className={slots.placeholder}>
                  <span className={slots.placeholderText}>
                    <Skeleton lines={1} role="label.lg" width={i % 2 ? "half" : "long"} />
                    <Skeleton lines={1} role="body.sm" width="short" />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        </Group>
        <ScrollButtons edges={scroll.edges} step={scroll.step} />
      </div>
    );
  }
  return (
    <div role="group" {...rest} {...data} className={cx(root, className)}>
      <div ref={scroll.ref} className={cx(slots.lanes, scroll.fade)}>
        {lanes.map((lane) => (
          <Lane key={lane.id} lane={lane} lanes={lanes} cards={cards.filter((c) => c.lane === lane.id)} dragType={dragType} headingLevel={headingLevel} onMove={onMove} onAction={onAction} />
        ))}
      </div>
      <ScrollButtons edges={scroll.edges} step={scroll.step} />
    </div>
  );
}
