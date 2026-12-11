"use client";
import { useId, useState, type ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import {
  buttonOptions,
  type ButtonEmphasis,
} from "../../components/button/variants.js";
import {
  CommandPalette,
  type CommandItem,
  type CommandSection,
} from "../../components/command-palette/CommandPalette.js";
import { Container } from "../../components/container/Container.js";
import { EmptyState } from "../../components/empty-state/EmptyState.js";
import { Grid } from "../../components/grid/Grid.js";
import { GridList, GridListItem } from "../../components/grid-list/GridList.js";
import { gridListAttributes, gridListSlots } from "../../components/grid-list/variants.js";
import { Heading } from "../../components/heading/Heading.js";
import { IconButton } from "../../components/icon-button/IconButton.js";
import { Link } from "../../components/link/Link.js";
import { SearchField } from "../../components/search-field/SearchField.js";
import { Skeleton } from "../../components/skeleton/Skeleton.js";
import { Text } from "../../components/text/Text.js";
import { config } from "../../compositions/config.js";
import { CloseIcon, HistoryIcon, SearchIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { searchAttributes, searchCopy, searchSlots } from "./variants.js";

const SECONDARY = ((["tonal", "outlined"] as const).find((e) =>
  (buttonOptions.emphasis as readonly string[]).includes(e),
) ?? "text") as ButtonEmphasis;

export interface SearchTemplateResult {
  id: string;
  title: string;
  description?: string;
  href?: string;
  /** A decorative icon or thumbnail before the text. */
  leading?: ReactNode;
  /** Metadata after the text. */
  meta?: ReactNode;
  /** Words that also match in the palette. */
  keywords?: string[];
}

export interface SearchTemplateGroup {
  id: string;
  /** The type of result: Courses, Articles, People. */
  title: string;
  results: SearchTemplateResult[];
  /** Where "See all" goes for this group. */
  moreHref?: string;
}

export interface SearchTemplateRecent {
  id: string;
  label: string;
}

export interface SearchTemplateProps {
  /** page: a results page; palette: the command palette over the current page. */
  mode?: "page" | "palette";
  /** The page's h1 (visually hidden in palette mode). */
  title: string;
  /** The search input's label; defaults to config.copy.search. */
  searchLabel?: string;
  placeholder?: string;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  onSubmit?: (query: string) => void;
  recent?: SearchTemplateRecent[];
  onRemoveRecent?: (id: string) => void;
  /** Popular searches: offered before typing and with no results. */
  suggestions?: string[];
  /** Searches related to the current query, beside the results. */
  related?: string[];
  /** Results for the current query, grouped by type. */
  groups: SearchTemplateGroup[];
  /** The total across groups; defaults to the results shown. */
  total?: number;
  /** A second recovery on no results, such as "Browse all courses". */
  browse?: { label: string; href?: string; onPress?: () => void };
  /** Palette mode: whether it is open, and where it renders (inline for docs). */
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  paletteFrame?: "overlay" | "inline";
  /** Page mode: loading keeps the search field and shows skeleton result groups while the results for the query load. */
  state?: "ready" | "loading";
  labels?: Partial<Record<keyof typeof searchCopy, string>>;
  className?: string;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

/** A search results page, or the command palette, with recent searches, grouped results and a no-results recovery. */
export function SearchTemplate({
  mode = "page",
  title,
  searchLabel = config.copy.search,
  placeholder,
  query,
  defaultQuery = "",
  onQueryChange,
  onSubmit,
  recent = [],
  onRemoveRecent,
  suggestions = [],
  related = [],
  groups,
  total,
  browse,
  isOpen,
  onOpenChange,
  paletteFrame = "overlay",
  state = "ready",
  labels,
  className,
}: SearchTemplateProps) {
  const copy = { ...searchCopy, ...labels };
  const loading = state === "loading" && mode === "page";
  const id = useId();
  const { className: root, ...data } = searchAttributes({});
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const [ownRecent, setOwnRecent] = useState(recent);
  const current = query ?? ownQuery;
  const q = current.trim();
  const shownRecent = onRemoveRecent ? recent : ownRecent;
  // Without onQueryChange the template filters the given results itself.
  const shown = onQueryChange
    ? groups
    : groups.map((g) => ({
        ...g,
        results: g.results.filter((r) =>
          [r.title, r.description ?? "", ...(r.keywords ?? [])].some((t) =>
            t.toLocaleLowerCase().includes(q.toLocaleLowerCase()),
          ),
        ),
      }));
  const count = total ?? shown.reduce((n, g) => n + g.results.length, 0);

  const setQuery = (next: string) => {
    setOwnQuery(next);
    onQueryChange?.(next);
  };
  const removeRecent = (rid: string) => {
    setOwnRecent((list) => list.filter((r) => r.id !== rid));
    onRemoveRecent?.(rid);
  };

  if (mode === "palette") {
    const sections: CommandSection[] = groups.map((g) => ({
      id: g.id,
      title: g.title,
      items: g.results.map((r): CommandItem => ({
        id: `${g.id}-${r.id}`,
        label: r.title,
        description: r.description,
        icon: r.leading,
        href: r.href,
        keywords: r.keywords,
      })),
    }));
    const recentItems: CommandItem[] = shownRecent.map((r) => ({
      id: `recent-${r.id}`,
      label: r.label,
      onAction: () => setQuery(r.label),
    }));
    return (
      <div className={className}>
        <Heading level={1} className="ds-visually-hidden">
          {title}
        </Heading>
        {/* A one-column grid track (minmax(0, 1fr)) keeps the inline palette inside narrow viewports. */}
        <Grid columns="1" gap="none">
          <CommandPalette
            frame={paletteFrame}
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            label={searchLabel}
            placeholder={placeholder}
            recent={recentItems}
            recentTitle={copy.recent}
            sections={sections}
            defaultQuery={defaultQuery}
            emptyLabel={(text) => fill(copy.noResultsTitle, { query: text })}
          />
        </Grid>
      </div>
    );
  }

  const chips = (items: string[]) => (
    <div className={searchSlots.chips}>
      {items.map((s) => (
        <Button
          key={s}
          size="sm"
          emphasis={SECONDARY}
          leadingIcon={<SearchIcon />}
          onPress={() => setQuery(s)}
        >
          {s}
        </Button>
      ))}
    </div>
  );

  const start = (
    <div className={searchSlots.groups}>
      {shownRecent.length > 0 && (
        <section
          className={searchSlots.section}
          aria-labelledby={`${id}-recent`}
        >
          <Heading
            level={2}
            role="title.lg"
            id={`${id}-recent`}
            className={searchSlots.heading}
          >
            {copy.recent}
          </Heading>
          <GridList
            aria-labelledby={`${id}-recent`}
            onAction={(key) =>
              setQuery(shownRecent.find((r) => r.id === key)?.label ?? "")
            }
          >
            {shownRecent.map((r) => (
              <GridListItem
                key={r.id}
                id={r.id}
                textValue={r.label}
                leading={<HistoryIcon />}
                trailing={
                  <IconButton
                    size="sm"
                    label={fill(copy.removeRecent, { label: r.label })}
                    onPress={() => removeRecent(r.id)}
                  >
                    <CloseIcon />
                  </IconButton>
                }
              >
                {r.label}
              </GridListItem>
            ))}
          </GridList>
        </section>
      )}
      {suggestions.length > 0 && (
        <section
          className={searchSlots.section}
          aria-labelledby={`${id}-popular`}
        >
          <Heading
            level={2}
            role="title.lg"
            id={`${id}-popular`}
            className={searchSlots.heading}
          >
            {copy.popular}
          </Heading>
          {chips(suggestions)}
        </section>
      )}
    </div>
  );

  const noResults = (
    <div className={searchSlots.groups}>
      <EmptyState
        headingLevel={2}
        title={fill(copy.noResultsTitle, { query: q })}
        icon={<SearchIcon />}
        actions={
          <>
            <Button emphasis="filled" onPress={() => setQuery("")}>
              {copy.clearSearch}
            </Button>
            {browse &&
              (browse.href ? (
                <Link href={browse.href}>{browse.label}</Link>
              ) : (
                <Button emphasis={SECONDARY} onPress={browse.onPress}>
                  {browse.label}
                </Button>
              ))}
          </>
        }
      >
        {copy.noResultsBody}
      </EmptyState>
      {suggestions.length > 0 && (
        <section
          className={searchSlots.section}
          aria-labelledby={`${id}-popular`}
        >
          <Heading
            level={2}
            role="title.lg"
            id={`${id}-popular`}
            className={searchSlots.heading}
          >
            {copy.popular}
          </Heading>
          {chips(suggestions)}
        </section>
      )}
    </div>
  );

  const results = (
    <div className={searchSlots.layout}>
      <div className={searchSlots.groups}>
        {shown
          .filter((g) => g.results.length)
          .map((g) => (
            <section
              key={g.id}
              className={searchSlots.section}
              aria-labelledby={`${id}-${g.id}`}
            >
              <Heading
                level={2}
                role="title.lg"
                id={`${id}-${g.id}`}
                className={searchSlots.heading}
              >
                {g.title}
              </Heading>
              <GridList aria-labelledby={`${id}-${g.id}`}>
                {g.results.map((r) => (
                  <GridListItem
                    key={r.id}
                    id={r.id}
                    href={r.href}
                    textValue={r.title}
                    leading={r.leading}
                    description={r.description}
                    trailing={
                      r.meta && (
                        <Text role="label.md" tone="secondary">
                          {r.meta}
                        </Text>
                      )
                    }
                  >
                    {r.title}
                  </GridListItem>
                ))}
              </GridList>
              {g.moreHref && (
                <Text as="p">
                  <Link
                    href={g.moreHref}
                  >{`${copy.seeAll} ${g.title.toLocaleLowerCase()}`}</Link>
                </Text>
              )}
            </section>
          ))}
      </div>
      {related.length > 0 && (
        <aside className={searchSlots.aside} aria-labelledby={`${id}-related`}>
          <Heading
            level={2}
            role="title.md"
            id={`${id}-related`}
            className={searchSlots.heading}
          >
            {copy.related}
          </Heading>
          {chips(related)}
        </aside>
      )}
    </div>
  );

  const { className: listRoot, ...listData } = gridListAttributes({});
  const placeholders = (
    <div className={searchSlots.layout} aria-busy="true">
    <div className={searchSlots.groups}>
      {Array.from({ length: Math.min(Math.max(shown.filter((g) => g.results.length).length, 2), 3) }, (_, i) => (
        <div key={i} className={searchSlots.section}>
          <Skeleton role="title.lg" lines={1} width="short" />
          <div {...listData} className={listRoot}>
            {Array.from({ length: 3 }, (_, j) => (
              <div key={j} className={gridListSlots.item}>
                <span className={gridListSlots.content}>
                  <span className={gridListSlots.text}>
                    <Skeleton role="label.lg" lines={1} width={j % 2 ? "half" : "long"} />
                    <Skeleton role="body.sm" lines={1} width={j % 2 ? "long" : "half"} />
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
      {related.length > 0 && (
        <div className={searchSlots.aside}>
          <Heading level={2} role="title.md" className={searchSlots.heading}>
            {copy.related}
          </Heading>
          <div className={searchSlots.chips}>
            {related.slice(0, 4).map((r) => (
              <Skeleton key={r} shape="button" />
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const hasResults = shown.some((g) => g.results.length);
  return (
    <Container width="app" spacing="section" className={className}>
      <div {...data} className={cx(root)}>
        <div className={searchSlots.hero} role="search">
          <Heading level={1} role="headline.lg" className={searchSlots.heading}>
            {title}
          </Heading>
          <SearchField
            label={searchLabel}
            placeholder={placeholder}
            value={current}
            onChange={setQuery}
            onSubmit={onSubmit}
            autoFocus={false}
          />
          <Text
            as="p"
            role="label.lg"
            tone="secondary"
            className={searchSlots.count}
            aria-live="polite"
          >
            {loading
              ? copy.loading
              : q && hasResults
              ? fill(copy.results, { count: count.toLocaleString(), query: q })
              : ""}
          </Text>
        </div>
        {loading ? placeholders : !q ? start : hasResults ? results : noResults}
      </div>
    </Container>
  );
}
