"use client";
import { useMemo, type ReactNode } from "react";
import {
  Button as AriaButton,
  Cell as AriaCell,
  Column as AriaColumn,
  ColumnResizer,
  ResizableTableContainer,
  Row as AriaRow,
  Table as AriaTable,
  TableBody as AriaTableBody,
  TableHeader as AriaTableHeader,
  TableLayout,
  Virtualizer,
  type Key,
  type SortDescriptor,
} from "react-aria-components";
import { ArrowDownIcon, ArrowUpIcon, SortIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { system } from "../../lib/system.js";
import { Menu, MenuItem, MenuTrigger } from "../menu/Menu.js";
import { tableAttributes, tableCopy, tableSlots as slots, type TableVariantProps } from "./variants.js";

export interface DataGridColumn {
  id: string;
  label: string;
  /** Right-aligned with tabular figures. */
  numeric?: boolean;
  /** Offers Sort ascending and Sort descending in the column's menu. */
  sortable?: boolean;
  /** The column that names each row (screen readers announce it with every cell). Default: the first. */
  isRowHeader?: boolean;
  /** Starting and smallest widths in px; people resize from there. */
  defaultWidth?: number;
  minWidth?: number;
}

export interface DataGridRow {
  id: string;
  [field: string]: unknown;
}

export interface DataGridProps<R extends DataGridRow> extends Pick<TableVariantProps, "density"> {
  "aria-label": string;
  columns: DataGridColumn[];
  rows: R[];
  /** Renders a cell; default is the field as text. */
  renderCell?: (row: R, columnId: string) => ReactNode;
  /** The app sorts (on the server for a large set) and passes the order back. */
  sortDescriptor?: SortDescriptor;
  onSortChange?: (sort: SortDescriptor) => void;
  className?: string;
}

const fill = (template: string, value: string) => template.replace("{column}", value);

/**
 * A large set of records: rows are virtualised (only those in view are in the page, each measured, so text
 * can grow), columns resize, and each column header is a menu with Sort and Resize, which keeps sorting
 * reachable by keyboard on a resizable column. The grid scrolls in its own region. See GUIDE.md.
 */
export function DataGrid<R extends DataGridRow>({ columns, rows, renderCell, sortDescriptor, onSortChange, density, className, ...rest }: DataGridProps<R>) {
  // A virtualised grid keeps its rows: it never becomes cards on phones (its rows are positioned by the
  // virtualiser), so the responsive attribute the card styles key on is left off; it scrolls instead.
  const { className: root, "data-responsive": _cards, ...data } = tableAttributes({ density });
  const rowHeight = data["data-density"] === "compact" ? system.rowHeight.compact : system.rowHeight.comfortable;
  const layout = useMemo(() => new TableLayout({ estimatedRowHeight: rowHeight, estimatedHeadingHeight: rowHeight }), [rowHeight]);
  const rowHeader = columns.find((c) => c.isRowHeader)?.id ?? columns[0]?.id;
  return (
    <div {...data} className={cx(root, className)}>
      <Virtualizer layout={layout}>
        <ResizableTableContainer className={slots.scroll}>
          <AriaTable {...rest} sortDescriptor={sortDescriptor} onSortChange={onSortChange} className={slots.table}>
            <AriaTableHeader className={slots.header}>
              {columns.map((c) => (
                <AriaColumn
                  key={c.id}
                  id={c.id}
                  isRowHeader={c.id === rowHeader}
                  allowsSorting={c.sortable}
                  defaultWidth={c.defaultWidth ?? 160}
                  minWidth={c.minWidth ?? 96}
                  className={cx(slots.column, c.numeric && slots.numeric)}
                >
                  {({ sortDirection, sort, startResize }) => (
                    <span className={slots.label}>
                      <MenuTrigger>
                        <AriaButton className={slots.columnMenu}>
                          {c.label}
                          {c.sortable && (
                            <span className={slots.sort} aria-hidden="true">
                              {sortDirection === "ascending" ? <ArrowUpIcon /> : sortDirection === "descending" ? <ArrowDownIcon /> : <SortIcon />}
                            </span>
                          )}
                        </AriaButton>
                        <Menu
                          aria-label={c.label}
                          onAction={(key: Key) => {
                            if (key === "asc") sort("ascending");
                            else if (key === "desc") sort("descending");
                            else if (key === "resize") startResize();
                          }}
                        >
                          {c.sortable && <MenuItem id="asc">{tableCopy.sortAscending}</MenuItem>}
                          {c.sortable && <MenuItem id="desc">{tableCopy.sortDescending}</MenuItem>}
                          <MenuItem id="resize">{tableCopy.resize}</MenuItem>
                        </Menu>
                      </MenuTrigger>
                      <ColumnResizer aria-label={fill(tableCopy.resizer, c.label)} className={slots.resizer} />
                    </span>
                  )}
                </AriaColumn>
              ))}
            </AriaTableHeader>
            <AriaTableBody items={rows} className={slots.body}>
              {(row) => (
                <AriaRow id={row.id} className={slots.row}>
                  {columns.map((c) => (
                    <AriaCell key={c.id} className={cx(slots.cell, c.numeric && slots.numeric)}>
                      {renderCell ? renderCell(row, c.id) : String(row[c.id] ?? "")}
                    </AriaCell>
                  ))}
                </AriaRow>
              )}
            </AriaTableBody>
          </AriaTable>
        </ResizableTableContainer>
      </Virtualizer>
    </div>
  );
}
