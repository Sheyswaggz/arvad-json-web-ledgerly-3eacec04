"use client";
import { Children, createContext, isValidElement, useContext, type ReactElement, type ReactNode, type Ref } from "react";
import {
  Cell as AriaCell,
  Checkbox,
  Collection,
  Column as AriaColumn,
  Row as AriaRow,
  Table as AriaTable,
  TableBody as AriaTableBody,
  TableHeader as AriaTableHeader,
  useTableOptions,
  type CellProps as AriaCellProps,
  type ColumnProps as AriaColumnProps,
  type RowProps as AriaRowProps,
  type TableBodyProps as AriaTableBodyProps,
  type TableHeaderProps as AriaTableHeaderProps,
  type TableProps as AriaTableProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, MinusIcon, SortIcon } from "../../icons/index.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { tableAttributes, tableCopy, tableSlots, type TableVariantProps } from "./variants.js";

const Labels = createContext({ selectAllLabel: "Select all", selectRowLabel: "Select" });
const Loading = createContext(false);

export interface TableProps extends Omit<AriaTableProps, "className" | "style">, TableVariantProps {
  /** The header checkbox's accessible name. */
  selectAllLabel?: string;
  /** Each row checkbox's accessible name. */
  selectRowLabel?: string;
  /** loading keeps the header and shows placeholder rows in place of the body; sorting and selection wait. */
  state?: "ready" | "loading";
  /** Placeholder rows while loading. Default 5. */
  loadingRows?: number;
  /** What screen readers hear while loading. Default "Loading rows". */
  loadingLabel?: string;
  className?: string;
  ref?: Ref<HTMLTableElement>;
}

interface PlaceholderColumn {
  numeric: boolean;
  /** The column's name, shown above each value when rows become cards; absent on the row header. */
  label?: ReactNode;
}

/** Each header column's alignment and name, read from the TableHeader child; undefined when it cannot be read. */
function headerColumns(children: ReactNode): PlaceholderColumn[] | undefined {
  const header = Children.toArray(children).find((c): c is ReactElement<TableHeaderProps<object>> => isValidElement(c) && c.type === TableHeader);
  if (!header) return undefined;
  const { columns, children: cols } = header.props;
  if (columns) return [...columns].map(() => ({ numeric: false }));
  if (typeof cols === "function") return undefined;
  return Children.toArray(cols as ReactNode).map((c) => {
    const props = isValidElement<ColumnProps>(c) ? c.props : undefined;
    return { numeric: !!props?.numeric, label: props?.isRowHeader ? undefined : props?.children };
  });
}

function PlaceholderBody({ columns, rows, compact }: { columns: PlaceholderColumn[]; rows: number; compact: boolean }) {
  const items = Array.from({ length: Math.max(1, rows) }, (_, i) => ({ id: `ds-loading-${i}`, index: i }));
  return (
    <AriaTableBody items={items} className={tableSlots.body}>
      {(item) => (
        <AriaRow id={item.id} className={tableSlots.row}>
          {columns.map((c, i) => (
            <AriaCell key={i} className={cx(tableSlots.cell, c.numeric && tableSlots.numeric)}>
              {c.label !== undefined && <span className={tableSlots.cellLabel} aria-hidden="true">{c.label}</span>}
              <span className={c.numeric ? tableSlots.placeholderNumeric : tableSlots.placeholder}>
                <Skeleton lines={1} role={compact ? "body.sm" : "body.md"} width={c.numeric ? "full" : (item.index + i) % 2 ? "half" : "long"} />
              </span>
            </AriaCell>
          ))}
        </AriaRow>
      )}
    </AriaTableBody>
  );
}

/** A table with sortable columns, row selection and a sticky header. Name it with aria-label or aria-labelledby. */
export function Table({
  density,
  overflow,
  responsive,
  selectAllLabel = "Select all",
  selectRowLabel = "Select",
  state = "ready",
  loadingRows = 5,
  loadingLabel = tableCopy.loading,
  className,
  ref,
  children,
  ...rest
}: TableProps) {
  const { className: root, ...data } = tableAttributes({ density, overflow, responsive });
  if (state === "loading") {
    const columns = headerColumns(children);
    const header = Children.toArray(children).find((c) => isValidElement(c) && c.type === TableHeader);
    const table = { ...rest, selectionMode: "none" as const, selectedKeys: undefined, defaultSelectedKeys: undefined, onSelectionChange: undefined, onSortChange: undefined, onRowAction: undefined };
    return (
      <Labels.Provider value={{ selectAllLabel, selectRowLabel }}>
        <Loading.Provider value>
          <div {...data} aria-busy="true" className={cx(root, className)}>
            <span className="ds-visually-hidden">{loadingLabel}</span>
            <AriaTable ref={ref as Ref<HTMLTableElement>} {...table} className={tableSlots.table}>
              {header}
              {columns?.length ? <PlaceholderBody columns={columns} rows={loadingRows} compact={data["data-density"] === "compact"} /> : <AriaTableBody className={tableSlots.body} />}
            </AriaTable>
          </div>
        </Loading.Provider>
      </Labels.Provider>
    );
  }
  return (
    <Labels.Provider value={{ selectAllLabel, selectRowLabel }}>
      <div {...data} className={cx(root, className)}>
        <AriaTable ref={ref as Ref<HTMLTableElement>} {...rest} className={tableSlots.table}>
          {children}
        </AriaTable>
      </div>
    </Labels.Provider>
  );
}

function SelectionCheckbox({ label }: { label: string }) {
  return (
    <Checkbox slot="selection" aria-label={label} className={tableSlots.checkbox}>
      {({ isIndeterminate }) => (
        <span className={tableSlots.check} aria-hidden="true">
          {isIndeterminate ? <MinusIcon /> : <CheckIcon />}
        </span>
      )}
    </Checkbox>
  );
}

export interface TableHeaderProps<T extends object> extends Omit<AriaTableHeaderProps<T>, "className" | "style"> {
  className?: string;
}

/** The header row; adds the select-all column when rows are selectable. */
export function TableHeader<T extends object>({ columns, children, className, ...rest }: TableHeaderProps<T>) {
  const { selectionBehavior, selectionMode } = useTableOptions();
  const { selectAllLabel } = useContext(Labels);
  return (
    <AriaTableHeader {...rest} className={cx(tableSlots.header, className)}>
      {selectionBehavior === "toggle" && (
        <AriaColumn className={tableSlots.column} aria-label={selectAllLabel}>
          {selectionMode === "multiple" && <SelectionCheckbox label={selectAllLabel} />}
        </AriaColumn>
      )}
      <Collection items={columns}>{children}</Collection>
    </AriaTableHeader>
  );
}

export interface ColumnProps extends Omit<AriaColumnProps, "className" | "style" | "children"> {
  children?: ReactNode;
  /** Right-align the header over a numeric column. */
  numeric?: boolean;
  className?: string;
}

/** A column header; sortable with allowsSorting. */
export function Column({ children, numeric, className, ...rest }: ColumnProps) {
  const loading = useContext(Loading);
  return (
    <AriaColumn {...rest} allowsSorting={loading ? false : rest.allowsSorting} className={cx(tableSlots.column, numeric && tableSlots.numeric, className)}>
      {({ allowsSorting, sortDirection }) => (
        <span className={tableSlots.label}>
          {children}
          {allowsSorting && (
            <span className={tableSlots.sort} aria-hidden="true">
              {sortDirection === "ascending" ? <ArrowUpIcon /> : sortDirection === "descending" ? <ArrowDownIcon /> : <SortIcon />}
            </span>
          )}
        </span>
      )}
    </AriaColumn>
  );
}

export interface TableBodyProps<T extends object> extends Omit<AriaTableBodyProps<T>, "className" | "style"> {
  className?: string;
}

export function TableBody<T extends object>({ className, ...rest }: TableBodyProps<T>) {
  return <AriaTableBody {...rest} className={cx(tableSlots.body, className)} />;
}

export interface RowProps<T extends object> extends Omit<AriaRowProps<T>, "className" | "style"> {
  className?: string;
}

/** A body row; adds its selection checkbox when rows are selectable. */
export function Row<T extends object>({ id, columns, children, className, ...rest }: RowProps<T>) {
  const { selectionBehavior } = useTableOptions();
  const { selectRowLabel } = useContext(Labels);
  return (
    <AriaRow id={id} {...rest} className={cx(tableSlots.row, className)}>
      {selectionBehavior === "toggle" && (
        <AriaCell className={tableSlots.cell}>
          <SelectionCheckbox label={selectRowLabel} />
        </AriaCell>
      )}
      <Collection items={columns}>{children}</Collection>
    </AriaRow>
  );
}

export interface CellProps extends Omit<AriaCellProps, "className" | "style"> {
  /** Right-align with tabular figures, for numbers and prices. */
  numeric?: boolean;
  /**
   * The column's name, shown above the value when rows become cards on phones (the header row is hidden
   * there, so this is also what a screen reader says the value is). Hidden in a table.
   */
  label?: ReactNode;
  /** A short value (a status, a name, a time): one line in a table, so the long text columns take the wrapping. */
  short?: boolean;
  /** The cell of the row-header column (the record's name): at least as wide as its longest word. */
  rowHeader?: boolean;
  /** Left off the card a row becomes below 600 px (responsive "cards"); shown in the table from 600 px up. */
  hideWhenNarrow?: boolean;
  className?: string;
}

export function Cell({ numeric, label, short, rowHeader, hideWhenNarrow, children, className, ...rest }: CellProps) {
  const name = label !== undefined && <span className={tableSlots.cellLabel}>{label}</span>;
  return (
    <AriaCell {...rest} className={cx(tableSlots.cell, rowHeader && tableSlots.rowHeader, hideWhenNarrow && tableSlots.narrowHidden, numeric && tableSlots.numeric, short && tableSlots.short, className)}>
      {typeof children === "function"
        ? (state) => (
            <>
              {name}
              {children(state)}
            </>
          )
        : (
            <>
              {name}
              {children}
            </>
          )}
    </AriaCell>
  );
}
