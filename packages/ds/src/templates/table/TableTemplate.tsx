"use client";
import { useMemo, useState, type ReactNode } from "react";
import type { Key, Selection, SortDescriptor } from "react-aria-components";
import { Button } from "../../components/button/Button.js";
import {
  buttonOptions,
  type ButtonEmphasis,
} from "../../components/button/variants.js";
import { Container } from "../../components/container/Container.js";
import { EmptyState } from "../../components/empty-state/EmptyState.js";
import { ErrorState } from "../../components/error-state/ErrorState.js";
import { FieldSizeProvider } from "../../components/field/FieldParts.js";
import { Grid } from "../../components/grid/Grid.js";
import { Heading } from "../../components/heading/Heading.js";
import { Pagination } from "../../components/pagination/Pagination.js";
import { SearchField } from "../../components/search-field/SearchField.js";
import { Select, SelectItem } from "../../components/select/Select.js";
import { useLoadingDelay } from "../../components/skeleton/Skeleton.js";
import { Stack } from "../../components/stack/Stack.js";
import { Surface } from "../../components/surface/Surface.js";
import {
  Cell,
  Column,
  Row,
  Table,
  TableBody,
  TableHeader,
} from "../../components/table/Table.js";
import { Text } from "../../components/text/Text.js";

const SECONDARY = ((["tonal", "outlined"] as const).find((e) =>
  (buttonOptions.emphasis as readonly string[]).includes(e),
) ?? "text") as ButtonEmphasis;

/** Template-owned labels; override any of them with the labels prop. */
const COPY = {
  row: "{count} row",
  rows: "{count} rows",
  selected: "{count} selected",
  clearSelection: "Clear selection",
  loading: "Loading rows",
  tryAgain: "Try again",
  clearSearch: "Clear search",
  emptyTitle: "No rows match your search",
  emptyBody: "Try a different search or filter.",
  noRowsTitle: "Nothing here yet",
  noRowsBody: "Rows show here as soon as there are any.",
  errorTitle: "We couldn't load this table",
  errorBody: "Check your connection, then try again.",
} as const;

export interface TableTemplateRow {
  id: string;
  [field: string]: unknown;
}

export interface TableTemplateColumn<R extends TableTemplateRow> {
  /** The row field this column shows and sorts by. */
  id: string;
  label: string;
  /** Right-aligned with tabular figures. */
  numeric?: boolean;
  /** Short values (a status, a name, a time) kept on one line; long text columns wrap. */
  short?: boolean;
  sortable?: boolean;
  /** The column that names each row (screen readers announce it with every cell). Default: the first column. */
  isRowHeader?: boolean;
  /** Renders the cell; default is the field as text. */
  render?: (row: R) => ReactNode;
  /**
   * Shown on the card a row becomes on a phone (responsive "cards", below 600 px). The row header always
   * is. Default: when no column sets it, the row header and the first two other columns; set it on the one
   * or two facts people scan for, and every other column waits for the table or the record's page.
   */
  narrow?: boolean;
}

export interface TableTemplateBulkAction {
  id: string;
  label: string;
  onAction?: (ids: string[]) => void;
}

export interface TableTemplateProps<R extends TableTemplateRow> {
  title: string;
  /** The empty state's illustration, when the system draws them: an <img> or <svg> with its own alt text, width and height. */
  emptyIllustration?: ReactNode;
  description?: ReactNode;
  /** Names the table; defaults to the title. */
  tableLabel?: string;
  columns: TableTemplateColumn<R>[];
  rows: R[];
  /** The total across pages; defaults to the rows shown. */
  total?: number;
  searchLabel: string;
  searchPlaceholder?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Whether a row matches the query when the template filters (onQueryChange unset). Default: any text field contains it. */
  matches?: (row: R, query: string) => boolean;
  filter?: {
    label: string;
    options: { id: string; label: string }[];
    value?: string;
    defaultValue?: string;
    onChange?: (id: string) => void;
  };
  /** The page's main action; with no search or filter active, the empty state offers it too. */
  primaryAction?: { label: string; icon?: ReactNode; onPress?: () => void };
  /** A switch between views of the same records (a SegmentedControl or links: Table, Board), beside the primary action. */
  view?: ReactNode;
  /** More filters after the first, in the search row (Selects, a filter menu): search, then every filter, in one row. */
  filters?: ReactNode;
  sort?: SortDescriptor;
  defaultSort?: SortDescriptor;
  onSortChange?: (sort: SortDescriptor) => void;
  /** Actions on the selected rows; rows are selectable when there are any. */
  bulkActions?: TableTemplateBulkAction[];
  defaultSelectedIds?: string[];
  page?: number;
  pageCount?: number;
  onPageChange?: (page: number) => void;
  hrefForPage?: (page: number) => string;
  state?: "ready" | "loading" | "empty" | "error";
  onRetry?: () => void;
  labels?: Partial<Record<keyof typeof COPY, string>>;
  className?: string;
}

const fill = (template: string, count: number) =>
  template.replace("{count}", count.toLocaleString());

const compare = (a: unknown, b: unknown) =>
  typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a ?? "").localeCompare(String(b ?? ""), undefined, {
        numeric: true,
      });

const defaultMatches = (row: TableTemplateRow, query: string) =>
  Object.values(row).some(
    (v) =>
      (typeof v === "string" || typeof v === "number") &&
      String(v).toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  );

/** Records in a sortable, selectable table with a toolbar, bulk actions, pagination and its loading, empty and error states. */
export function TableTemplate<R extends TableTemplateRow>({
  title,
  emptyIllustration,
  description,
  tableLabel,
  columns,
  rows,
  total,
  searchLabel,
  searchPlaceholder,
  query,
  onQueryChange,
  matches = defaultMatches,
  filter,
  filters,
  primaryAction,
  view,
  sort,
  defaultSort,
  onSortChange,
  bulkActions = [],
  defaultSelectedIds,
  page = 1,
  pageCount = 1,
  onPageChange,
  hrefForPage,
  state = "ready",
  onRetry,
  labels,
  className,
}: TableTemplateProps<R>) {
  const copy = { ...COPY, ...labels };
  // The status line says "Loading" only once the skeleton rows show, after the page-wide delay.
  const loadingShown = useLoadingDelay(state === "loading");
  const [ownQuery, setOwnQuery] = useState("");
  const [ownSort, setOwnSort] = useState<SortDescriptor | undefined>(
    defaultSort,
  );
  const [ownFilter, setOwnFilter] = useState<string | undefined>(
    filter?.defaultValue ?? filter?.options[0]?.id,
  );
  const [ownPage, setOwnPage] = useState(page);
  const [selected, setSelected] = useState<Selection>(
    new Set(defaultSelectedIds ?? []),
  );
  const currentQuery = query ?? ownQuery;
  const currentSort = sort ?? ownSort;
  const currentPage = onPageChange ? page : ownPage;

  const visible = useMemo(() => {
    const q = currentQuery.trim();
    const found =
      q && !onQueryChange ? rows.filter((r) => matches(r, q)) : rows;
    if (!currentSort || sort) return found;
    const k = String(currentSort.column);
    const dir = currentSort.direction === "descending" ? -1 : 1;
    return [...found].sort((a, b) => compare(a[k], b[k]) * dir);
  }, [rows, currentQuery, currentSort, sort, onQueryChange, matches]);

  const selectable = bulkActions.length > 0 && state === "ready";
  const selectedIds =
    selected === "all" ? visible.map((r) => r.id) : [...selected].map(String);
  const rowHeader = columns.find((c) => c.isRowHeader)?.id ?? columns[0]?.id;
  // The columns a phone's card shows: the row header plus the marked ones, or the first two others.
  const marked = columns.some((c) => c.narrow);
  const onCard = new Set([rowHeader, ...(marked ? columns.filter((c) => c.narrow) : columns.filter((c) => c.id !== rowHeader).slice(0, 2)).map((c) => c.id)]);
  const empty =
    state === "empty" || (state === "ready" && visible.length === 0);

  // A search or a filter other than its first option ("All") narrows the rows; only then can clearing help.
  const currentFilter = filter?.value ?? ownFilter;
  const narrowed = currentQuery.trim() !== "" || (!!filter && currentFilter !== filter.options[0]?.id);
  const clearSearch = () => {
    setOwnQuery("");
    onQueryChange?.("");
    const first = filter?.options[0]?.id;
    if (filter && first !== undefined && currentFilter !== first) {
      setOwnFilter(first);
      filter.onChange?.(first);
    }
  };

  const body = (() => {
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
    if (empty)
      return (
        <EmptyState
          headingLevel={2}
          title={narrowed ? copy.emptyTitle : copy.noRowsTitle}
          illustration={emptyIllustration}
          actions={
            narrowed ? (
              <Button emphasis="filled" onPress={clearSearch}>
                {copy.clearSearch}
              </Button>
            ) : primaryAction ? (
              <Button emphasis="filled" leadingIcon={primaryAction.icon} onPress={primaryAction.onPress}>
                {primaryAction.label}
              </Button>
            ) : undefined
          }
        >
          {narrowed ? copy.emptyBody : copy.noRowsBody}
        </EmptyState>
      );
    return (
      <Table
        aria-label={tableLabel ?? title}
        state={state === "loading" ? "loading" : "ready"}
        loadingRows={6}
        loadingLabel={copy.loading}
        selectionMode={selectable ? "multiple" : "none"}
        selectedKeys={selected}
        onSelectionChange={setSelected}
        sortDescriptor={currentSort}
        onSortChange={(s) => {
          setOwnSort(s);
          onSortChange?.(s);
        }}
      >
        <TableHeader>
          {columns.map((c) => (
            <Column
              key={c.id}
              id={c.id}
              isRowHeader={c.id === rowHeader}
              allowsSorting={c.sortable}
              numeric={c.numeric}
            >
              {c.label}
            </Column>
          ))}
        </TableHeader>
        {/* React Aria keeps a row's cells until the row object changes; listing the columns (whose render
            functions read the app's other data) re-renders the rows whenever a new set of columns arrives. */}
        <TableBody items={visible} dependencies={[columns]}>
          {(row) => (
            <Row id={row.id}>
              {columns.map((c) => (
                <Cell key={c.id} numeric={c.numeric} short={c.short} rowHeader={c.id === rowHeader} hideWhenNarrow={!onCard.has(c.id)} label={c.id === rowHeader ? undefined : c.label}>
                  {c.render ? c.render(row) : String(row[c.id] ?? "")}
                </Cell>
              ))}
            </Row>
          )}
        </TableBody>
      </Table>
    );
  })();

  return (
    <Container width="app" spacing="section" className={className}>
      {/* A one-column grid track (minmax(0, 1fr)) lets a wide table scroll inside its own frame instead of widening the page. */}
      <Grid columns="1" gap="lg">
        <Stack gap="xs">
          <Heading level={1} role="headline.lg">
            {title}
          </Heading>
          {description && (
            <Text as="p" tone="secondary">
              {description}
            </Text>
          )}
          <Text as="p" role="label.lg" tone="secondary" aria-live="polite">
            {state === "loading"
              ? loadingShown
                ? copy.loading
                : ""
              : state === "ready"
                ? fill((total ?? visible.length) === 1 ? copy.row : copy.rows, total ?? visible.length)
                : ""}
          </Text>
        </Stack>

        {/* One height for the row: every field (the template's and the app's filters) at md, beside md buttons. */}
        <FieldSizeProvider value="md">
        <Stack
          direction="row"
          wrap="wrap"
          align="end"
          justify="between"
          gap="md"
        >
          <Stack
            direction="row"
            wrap="wrap"
            align="end"
            gap="sm"
            role="search"
            aria-label={searchLabel}
          >
            <SearchField
              label={searchLabel}
              placeholder={searchPlaceholder}
              value={currentQuery}
              onChange={(v) => {
                setOwnQuery(v);
                onQueryChange?.(v);
              }}
            />
            {filter && (
              <Select
                label={filter.label}
                value={filter.value ?? ownFilter}
                onChange={(k: Key | null) => {
                  if (k == null) return;
                  setOwnFilter(String(k));
                  filter.onChange?.(String(k));
                }}
              >
                {filter.options.map((o) => (
                  <SelectItem key={o.id} id={o.id}>
                    {o.label}
                  </SelectItem>
                ))}
              </Select>
            )}
            {filters}
          </Stack>
          {/* The view switch and the primary action stay together at the end, wrapping as one group. */}
          {(view || primaryAction) && (
            <Stack direction="row" wrap="wrap" align="end" gap="sm">
              {view}
              {primaryAction && (
                <Button
                  emphasis="filled"
                  leadingIcon={primaryAction.icon}
                  onPress={primaryAction.onPress}
                >
                  {primaryAction.label}
                </Button>
              )}
            </Stack>
          )}
        </Stack>
        </FieldSizeProvider>

        {selectable && selectedIds.length > 0 && (
          <Surface surface="sunken" padding="sm" corner="card">
            <Stack
              direction="row"
              wrap="wrap"
              align="center"
              justify="between"
              gap="sm"
              role="toolbar"
              aria-label={fill(copy.selected, selectedIds.length)}
            >
              <Text role="label.lg" aria-live="polite">
                {fill(copy.selected, selectedIds.length)}
              </Text>
              <Stack direction="row" wrap="wrap" gap="sm">
                {bulkActions.map((a, i) => (
                  <Button
                    key={a.id}
                    emphasis={i === 0 ? SECONDARY : "text"}
                    onPress={() => a.onAction?.(selectedIds)}
                  >
                    {a.label}
                  </Button>
                ))}
                <Button emphasis="text" onPress={() => setSelected(new Set())}>
                  {copy.clearSelection}
                </Button>
              </Stack>
            </Stack>
          </Surface>
        )}

        <div>{body}</div>

        {state === "ready" && !empty && pageCount > 1 && (
          <Stack direction="row" justify="center">
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              hrefFor={hrefForPage}
              onPageChange={(p) => {
                setOwnPage(p);
                onPageChange?.(p);
              }}
            />
          </Stack>
        )}
      </Grid>
    </Container>
  );
}
