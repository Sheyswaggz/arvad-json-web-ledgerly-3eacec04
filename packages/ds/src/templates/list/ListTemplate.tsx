"use client";
import { useId, useState, type ReactNode } from "react";
import type { Key, Selection } from "react-aria-components";
import { Avatar } from "../../components/avatar/Avatar.js";
import { Badge } from "../../components/badge/Badge.js";
import { Button } from "../../components/button/Button.js";
import {
  buttonOptions,
  type ButtonEmphasis,
} from "../../components/button/variants.js";
import { Card } from "../../components/card/Card.js";
import { Checkbox } from "../../components/checkbox/Checkbox.js";
import { CheckboxGroup } from "../../components/checkbox-group/CheckboxGroup.js";
import { Container } from "../../components/container/Container.js";
import { EmptyState } from "../../components/empty-state/EmptyState.js";
import { ErrorState } from "../../components/error-state/ErrorState.js";
import { Grid } from "../../components/grid/Grid.js";
import { GridList, GridListItem } from "../../components/grid-list/GridList.js";
import { Heading } from "../../components/heading/Heading.js";
import { Image } from "../../components/image/Image.js";
import { Pagination } from "../../components/pagination/Pagination.js";
import { SearchField } from "../../components/search-field/SearchField.js";
import { Select, SelectItem } from "../../components/select/Select.js";
import { Surface } from "../../components/surface/Surface.js";
import { Skeleton, useLoadingDelay } from "../../components/skeleton/Skeleton.js";
import { Tag, TagGroup } from "../../components/tag/TagGroup.js";
import { Text } from "../../components/text/Text.js";
import { FilterIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { listAttributes, listCopy, listSlots } from "./variants.js";

const SECONDARY = ((["tonal", "outlined"] as const).find((e) =>
  (buttonOptions.emphasis as readonly string[]).includes(e),
) ?? "text") as ButtonEmphasis;

export interface ListTemplateFacet {
  id: string;
  label: string;
  options: { id: string; label: string; count?: number }[];
}

export interface ListTemplateItem {
  id: string;
  title: string;
  eyebrow?: string;
  description?: string;
  /** Metadata after the text: a rating, a price, a duration. */
  meta?: ReactNode;
  href?: string;
  image?: { src: string; alt: string };
  /** For people and organisations: an avatar instead of an image. */
  avatar?: { name: string; src?: string };
  /** A short status label: New, Bestseller. */
  badge?: string;
}

export interface ListTemplateBulkAction {
  id: string;
  label: string;
  onAction?: (ids: string[]) => void;
}

/** Filter selections: facet id → selected option ids. */
export type ListTemplateFilters = Record<string, string[]>;

export interface ListTemplateProps {
  title: string;
  description?: ReactNode;
  items: ListTemplateItem[];
  /** The total across pages; defaults to items.length. */
  total?: number;
  /** list: rows with a thumbnail; cards: a responsive card grid. */
  view?: "list" | "cards";
  searchLabel: string;
  searchPlaceholder?: string;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  onSearch?: (query: string) => void;
  sortOptions: { id: string; label: string }[];
  sort?: string;
  defaultSort?: string;
  onSortChange?: (sort: string) => void;
  facets: ListTemplateFacet[];
  filters?: ListTemplateFilters;
  defaultFilters?: ListTemplateFilters;
  onFiltersChange?: (filters: ListTemplateFilters) => void;
  /** Actions on the selected rows; selection mode is offered when there are any (list view). */
  bulkActions?: ListTemplateBulkAction[];
  /** Start in selection mode with these rows selected. */
  defaultSelectedIds?: string[];
  page?: number;
  pageCount?: number;
  onPageChange?: (page: number) => void;
  hrefForPage?: (page: number) => string;
  /** loading shows skeleton rows; empty and error replace the results. */
  state?: "ready" | "loading" | "empty" | "error";
  onRetry?: () => void;
  emptyTitle?: string;
  emptyBody?: string;
  /** The empty state's illustration, when the system draws them: an <img> or <svg> with its own alt text, width and height. */
  emptyIllustration?: ReactNode;
  labels?: Partial<Record<keyof typeof listCopy, string>>;
  className?: string;
}

const fill = (template: string, count: number) =>
  template.replace("{count}", count.toLocaleString());

/** A browsable collection with filters, sort, search, selection and its loading, empty and error states. */
export function ListTemplate({
  title,
  description,
  items,
  total,
  view = "list",
  searchLabel,
  searchPlaceholder,
  query,
  defaultQuery = "",
  onQueryChange,
  onSearch,
  sortOptions,
  sort,
  defaultSort,
  onSortChange,
  facets,
  filters,
  defaultFilters = {},
  onFiltersChange,
  bulkActions = [],
  defaultSelectedIds,
  page = 1,
  pageCount = 1,
  onPageChange,
  hrefForPage,
  state = "ready",
  onRetry,
  emptyTitle,
  emptyBody,
  emptyIllustration,
  labels,
  className,
}: ListTemplateProps) {
  const copy = { ...listCopy, ...labels };
  const id = useId();
  const { className: root, ...data } = listAttributes({});
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const [ownSort, setOwnSort] = useState<string>(
    defaultSort ?? sortOptions[0]?.id ?? "",
  );
  const [ownFilters, setOwnFilters] =
    useState<ListTemplateFilters>(defaultFilters);
  const [ownPage, setOwnPage] = useState(page);
  const [selecting, setSelecting] = useState(Boolean(defaultSelectedIds));
  const [selected, setSelected] = useState<Selection>(
    new Set(defaultSelectedIds ?? []),
  );
  const currentQuery = query ?? ownQuery;
  const currentSort = sort ?? ownSort;
  const currentFilters = filters ?? ownFilters;
  const currentPage = onPageChange ? page : ownPage;

  const setFilters = (next: ListTemplateFilters) => {
    setOwnFilters(next);
    onFiltersChange?.(next);
  };
  const clearFilters = () =>
    setFilters(Object.fromEntries(facets.map((f) => [f.id, []])));
  const chipKeys = facets.flatMap((f) =>
    (currentFilters[f.id] ?? []).map((o) => `${f.id}:${o}`),
  );
  const onChipsChange = (keys: Selection) => {
    const list =
      keys === "all"
        ? facets.flatMap((f) => f.options.map((o) => `${f.id}:${o.id}`))
        : [...keys].map(String);
    setFilters(
      Object.fromEntries(
        facets.map((f) => [
          f.id,
          list
            .filter((k) => k.startsWith(`${f.id}:`))
            .map((k) => k.slice(f.id.length + 1)),
        ]),
      ),
    );
  };

  const loading = state === "loading";
  // The count line says "Loading" only once the skeleton rows show, after the page-wide delay.
  const loadingShown = useLoadingDelay(loading);
  const canSelect =
    view === "list" && bulkActions.length > 0 && state === "ready";
  const selectedIds =
    selected === "all" ? items.map((i) => i.id) : [...selected].map(String);
  const count = total ?? items.length;

  const stopSelecting = () => {
    setSelecting(false);
    setSelected(new Set());
  };

  const results = (() => {
    if (state === "error")
      return (
        <ErrorState
          headingLevel={2}
          title={copy.errorTitle}
          actions={
            onRetry && (
              <Button emphasis="filled" onPress={onRetry}>
                {copy.tryAgain}
              </Button>
            )
          }
        >
          {copy.errorBody}
        </ErrorState>
      );
    if (state === "empty")
      return (
        <EmptyState
          headingLevel={2}
          title={emptyTitle ?? copy.emptyTitle}
          illustration={emptyIllustration}
          actions={
            <Button emphasis="filled" onPress={clearFilters}>
              {copy.clearFilters}
            </Button>
          }
        >
          {emptyBody ?? copy.emptyBody}
        </EmptyState>
      );
    if (loading)
      return (
        <ul className={listSlots.items} aria-hidden="true">
          {Array.from(
            { length: Math.min(Math.max(items.length, 3), 6) },
            (_, i) => (
              <li key={i}>
                <Card>
                  <Skeleton shape="text" lines={2} />
                </Card>
              </li>
            ),
          )}
        </ul>
      );
    if (view === "cards")
      return (
        <Grid as="ul" columns="1/2" gap="md" aria-label={title}>
          {items.map((item) => (
            <li key={item.id} className={listSlots.cell}>
              <Card
                href={item.href}
                headingLevel={2}
                eyebrow={item.eyebrow}
                title={item.title}
                description={item.description}
                media={
                  item.image && (
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      ratio="wide"
                      corner="none"
                      loading="eager"
                    />
                  )
                }
                footer={
                  (item.meta || item.badge) && (
                    <>
                      {item.badge && (
                        <Badge kind="label" emphasis="tonal" tone="primary">
                          {item.badge}
                        </Badge>
                      )}{" "}
                      {item.meta}
                    </>
                  )
                }
              />
            </li>
          ))}
        </Grid>
      );
    return (
      <GridList
        aria-label={title}
        selectionMode={selecting ? "multiple" : "none"}
        selectedKeys={selected}
        onSelectionChange={setSelected}
        selectLabel={copy.select}
      >
        {items.map((item) => (
          <GridListItem
            key={item.id}
            id={item.id}
            textValue={item.title}
            href={selecting ? undefined : item.href}
            leading={
              item.avatar ? (
                <Avatar
                  name={item.avatar.name}
                  src={item.avatar.src}
                  decorative
                />
              ) : item.image ? (
                <span className={listSlots.thumb}>
                  <Image
                    src={item.image.src}
                    alt={item.image.alt}
                    ratio="square"
                    loading="eager"
                  />
                </span>
              ) : undefined
            }
            description={
              <>
                {[item.eyebrow, item.description].filter(Boolean).join(" · ")}
                {(item.meta || item.badge) && (
                  <>
                    <br />
                    {/* Rows drop the badge while selecting, so the checkbox column fits on phones at large text sizes. */}
                    {item.badge && !selecting && (
                      <Badge kind="label" emphasis="tonal" tone="primary">
                        {item.badge}
                      </Badge>
                    )}{" "}
                    {item.meta}
                  </>
                )}
              </>
            }
          >
            {item.title}
          </GridListItem>
        ))}
      </GridList>
    );
  })();

  return (
    <Container width="app" spacing="section" className={className}>
      <div {...data} className={cx(root)}>
        <div className={listSlots.header}>
          <Heading level={1} role="headline.lg" className={listSlots.heading}>
            {title}
          </Heading>
          {description && (
            <Text as="p" tone="secondary" role="body.lg">
              {description}
            </Text>
          )}
          <Text
            as="p"
            role="label.lg"
            tone="secondary"
            className={listSlots.count}
            aria-live="polite"
          >
            {loading
              ? loadingShown
                ? copy.loading
                : ""
              : state === "ready"
                ? fill(copy.results, count)
                : ""}
          </Text>
        </div>

        <div
          className={listSlots.toolbar}
          role="search"
          aria-label={searchLabel}
        >
          <div className={listSlots.search}>
            <SearchField
              size="md"
              label={searchLabel}
              placeholder={searchPlaceholder}
              value={currentQuery}
              onChange={(v) => {
                setOwnQuery(v);
                onQueryChange?.(v);
              }}
              onSubmit={onSearch}
            />
          </div>
          <div className={listSlots.controls}>
            <Select
              size="md"
              label={copy.sortBy}
              value={currentSort}
              onChange={(k: Key | null) => {
                if (k == null) return;
                setOwnSort(String(k));
                onSortChange?.(String(k));
              }}
            >
              {sortOptions.map((o) => (
                <SelectItem key={o.id} id={o.id}>
                  {o.label}
                </SelectItem>
              ))}
            </Select>
            {canSelect && !selecting && (
              <Button emphasis={SECONDARY} onPress={() => setSelecting(true)}>
                {copy.select}
              </Button>
            )}
          </div>
        </div>

        {facets.length > 0 && (
          <div className={listSlots.chips}>
            <TagGroup
              label={copy.filters}
              selectionMode="multiple"
              selectedKeys={chipKeys}
              onSelectionChange={onChipsChange}
            >
              {facets.flatMap((f) =>
                f.options.map((o) => (
                  <Tag
                    key={`${f.id}:${o.id}`}
                    id={`${f.id}:${o.id}`}
                    textValue={o.label}
                  >
                    {o.label}
                  </Tag>
                )),
              )}
            </TagGroup>
          </div>
        )}

        <div className={listSlots.layout}>
          {facets.length > 0 && (
            <aside
              className={listSlots.facets}
              aria-labelledby={`${id}-filters`}
            >
              <Heading
                level={2}
                role="title.md"
                id={`${id}-filters`}
                className={listSlots.heading}
              >
                <FilterIcon /> {copy.filters}
              </Heading>
              {facets.map((f) => (
                <CheckboxGroup
                  key={f.id}
                  label={f.label}
                  value={currentFilters[f.id] ?? []}
                  onChange={(v) => setFilters({ ...currentFilters, [f.id]: v })}
                >
                  {f.options.map((o) => (
                    <Checkbox key={o.id} value={o.id}>
                      {o.count === undefined
                        ? o.label
                        : `${o.label} (${o.count.toLocaleString()})`}
                    </Checkbox>
                  ))}
                </CheckboxGroup>
              ))}
              {chipKeys.length > 0 && (
                <div>
                  <Button emphasis="text" onPress={clearFilters}>
                    {copy.clearFilters}
                  </Button>
                </div>
              )}
            </aside>
          )}

          <section
            className={listSlots.results}
            aria-label={title}
            aria-busy={loading || undefined}
          >
            {selecting && (
              <Surface surface="sunken" padding="sm" corner="card">
                <div
                  className={listSlots.contextual}
                  role="toolbar"
                  aria-label={fill(copy.selected, selectedIds.length)}
                >
                  <Text role="label.lg" aria-live="polite">
                    {fill(copy.selected, selectedIds.length)}
                  </Text>
                  <div className={listSlots.controls}>
                    {bulkActions.map((a) => (
                      <Button
                        key={a.id}
                        emphasis="text"
                        isDisabled={selectedIds.length === 0}
                        onPress={() => a.onAction?.(selectedIds)}
                      >
                        {a.label}
                      </Button>
                    ))}
                    <Button emphasis="text" onPress={stopSelecting}>
                      {copy.cancel}
                    </Button>
                  </div>
                </div>
              </Surface>
            )}
            {results}
            {state === "ready" && pageCount > 1 && (
              <div className={listSlots.footer}>
                <Pagination
                  page={currentPage}
                  pageCount={pageCount}
                  hrefFor={hrefForPage}
                  onPageChange={(p) => {
                    setOwnPage(p);
                    onPageChange?.(p);
                  }}
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </Container>
  );
}
