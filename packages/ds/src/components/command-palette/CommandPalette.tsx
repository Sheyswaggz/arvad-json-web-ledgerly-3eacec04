"use client";
import {
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  Autocomplete,
  Dialog as AriaDialog,
  Header,
  Input,
  Keyboard,
  Menu,
  MenuItem,
  MenuSection,
  Modal,
  ModalOverlay,
  SearchField,
  Text,
  useFilter,
  type ModalOverlayProps,
} from "react-aria-components";
import { HistoryIcon, SearchIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { useScrollableRegion } from "../dialog/scrollable.js";
import { resultsFor } from "./results.js";
import {
  commandPaletteAttributes,
  commandPaletteCopy,
  commandPaletteSlots,
  type CommandPaletteVariantProps,
} from "./variants.js";

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  /** A decorative icon. */
  icon?: ReactNode;
  /** The shortcut, as shown: "⌘D". */
  shortcut?: string;
  /** Extra words that should match the search, such as synonyms. */
  keywords?: string[];
  /** Navigate here when chosen. */
  href?: string;
  onAction?: () => void;
}

export interface CommandSection {
  id: string;
  title: string;
  items: CommandItem[];
  /** The app already matched these items to the query (a search on its server): listed as they are, not filtered again. */
  matched?: boolean;
}

export interface CommandPaletteProps
  extends
    Omit<ModalOverlayProps, "className" | "style" | "children">,
    CommandPaletteVariantProps {
  /** Shown before the person types. */
  recent?: CommandItem[];
  /** Searched as the person types; sections with no match are hidden. */
  sections: CommandSection[];
  /** Open with ⌘K / Ctrl+K (calls onOpenChange). Default true. */
  globalShortcut?: boolean;
  label?: string;
  placeholder?: string;
  recentTitle?: string;
  /** The empty state's text for a query. */
  emptyLabel?: (query: string) => string;
  closeHint?: string;
  /** What is typed, when the app holds it (to search its own records as the person types). */
  query?: string;
  /** Called with the new text on every change to the field, controlled or not. */
  onQueryChange?: (query: string) => void;
  /** The text the field starts with when the app does not hold the query. */
  defaultQuery?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

function Item({ item }: { item: CommandItem }) {
  return (
    <MenuItem
      id={item.id}
      href={item.href}
      onAction={item.onAction}
      textValue={item.label}
      className={commandPaletteSlots.item}
    >
      {item.icon && (
        <span className={commandPaletteSlots.icon} aria-hidden="true">
          {item.icon}
        </span>
      )}
      <span className={commandPaletteSlots.text}>
        <Text slot="label" className={commandPaletteSlots.label}>
          {item.label}
        </Text>
        {item.description && (
          <Text slot="description" className={commandPaletteSlots.description}>
            {item.description}
          </Text>
        )}
      </span>
      {item.shortcut && (
        <Keyboard className={commandPaletteSlots.shortcut}>
          {item.shortcut}
        </Keyboard>
      )}
    </MenuItem>
  );
}

/**
 * A modal search over pages and actions. Focus starts in the search field and stays there; arrow
 * keys move through results, Enter runs one, Escape closes and focus returns to where it was.
 * `query` with `onQueryChange` hands the typed text to the app, which can add sections it matched
 * itself (`matched`). `frame="inline"` renders it in the page flow for documentation.
 */
export function CommandPalette({
  recent = [],
  sections,
  globalShortcut = true,
  label = commandPaletteCopy.label,
  placeholder = commandPaletteCopy.placeholder,
  recentTitle = commandPaletteCopy.recent,
  emptyLabel = (q) => commandPaletteCopy.empty.replace("{query}", q),
  closeHint = commandPaletteCopy.close,
  query: controlledQuery,
  onQueryChange,
  defaultQuery = "",
  frame,
  isOpen,
  onOpenChange,
  className,
  ref,
  ...rest
}: CommandPaletteProps) {
  const { className: root, ...data } = commandPaletteAttributes({
    frame,
  });
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const query = controlledQuery ?? ownQuery;
  const setQuery = (next: string) => {
    if (controlledQuery === undefined) setOwnQuery(next);
    onQueryChange?.(next);
  };
  const { contains } = useFilter({ sensitivity: "base" });
  const titleId = useId();
  // Results scroll in their own box; once they overflow, keyboard users can focus and scroll it.
  const results = useScrollableRegion<HTMLDivElement>(titleId);
  const resultsRegion = results.props.role ? { ...results.props, "aria-labelledby": undefined, "aria-label": label } : {};

  useEffect(() => {
    if (!globalShortcut || frame === "inline") return;
    const onKey = (e: KeyboardEvent) => {
      // A chord another control already took (a text editor's link shortcut) stays with it.
      if (!e.defaultPrevented && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange?.(!isOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [globalShortcut, frame, isOpen, onOpenChange]);

  const visible = useMemo(
    () => resultsFor({ query, recent, recentTitle, sections, contains }),
    [query, recent, sections, recentTitle, contains],
  );

  const body = (
    <Autocomplete inputValue={query} onInputChange={setQuery}>
      <SearchField
        aria-label={label}
        autoFocus={frame !== "inline"}
        className={commandPaletteSlots.search}
      >
        <span className={commandPaletteSlots.searchIcon} aria-hidden="true">
          <SearchIcon />
        </span>
        <Input
          placeholder={placeholder}
          className={commandPaletteSlots.input}
        />
        <Keyboard className={commandPaletteSlots.hint}>{closeHint}</Keyboard>
      </SearchField>
      <div ref={results.ref} className={commandPaletteSlots.results} {...resultsRegion}>
      <Menu
        aria-label={label}
        className={commandPaletteSlots.list}
        renderEmptyState={() => (
          <div className={commandPaletteSlots.empty}>
            {emptyLabel(query.trim())}
          </div>
        )}
      >
        {visible.map((section) => (
          <MenuSection
            key={section.id}
            id={section.id}
            className={commandPaletteSlots.section}
          >
            <Header className={commandPaletteSlots.header}>
              {section.title}
            </Header>
            {section.items.map((item) => (
              <Item key={item.id} item={section.id === "recent" ? { ...item, icon: item.icon ?? <HistoryIcon /> } : item} />
            ))}
          </MenuSection>
        ))}
      </Menu>
      </div>
    </Autocomplete>
  );

  if (frame === "inline")
    return (
      <div ref={ref} {...data} className={cx(root, className)}>
        <div className={commandPaletteSlots.modal}>
          <section
            className={commandPaletteSlots.dialog}
            aria-labelledby={titleId}
          >
            <span id={titleId} hidden>
              {label}
            </span>
            {body}
          </section>
        </div>
      </div>
    );

  return (
    <ModalOverlay
      ref={ref}
      isDismissable
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      <Modal className={commandPaletteSlots.modal}>
        <AriaDialog aria-label={label} className={commandPaletteSlots.dialog}>
          {body}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
