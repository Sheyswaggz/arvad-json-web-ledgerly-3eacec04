"use client";
import type { ReactNode } from "react";
import {
  Button as AriaButton,
  Collection,
  Tree as AriaTree,
  TreeItem as AriaTreeItem,
  TreeItemContent,
  useLocale,
  type Key,
  type Selection,
} from "react-aria-components";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { Skeleton, type SkeletonWidth } from "../skeleton/Skeleton.js";
import { treeAttributes, treeCopy, treeSlots as slots } from "./variants.js";

export interface TreeNode {
  id: string;
  label: string;
  /** A decorative icon before the label. */
  icon?: ReactNode;
  children?: TreeNode[];
  isDisabled?: boolean;
}

export interface TreeProps {
  "aria-label": string;
  items: TreeNode[];
  /** none (default), single or multiple. */
  selectionMode?: "none" | "single" | "multiple";
  selectedKeys?: Iterable<Key>;
  defaultSelectedKeys?: Iterable<Key>;
  onSelectionChange?: (keys: Selection) => void;
  expandedKeys?: Iterable<Key>;
  defaultExpandedKeys?: Iterable<Key>;
  onExpandedChange?: (keys: Set<Key>) => void;
  /** Called when an item is activated (Enter, a press): open a folder's contents, go to a page. */
  onAction?: (id: Key) => void;
  /** loading shows placeholder items in the loaded items' geometry until the items arrive. */
  state?: "ready" | "loading";
  /** What is loading, read by screen readers. Default "Loading". */
  loadingLabel?: string;
  /** Placeholder items while loading. Default 4. */
  loadingRows?: number;
  className?: string;
}

const LABEL_WIDTHS: SkeletonWidth[] = ["half", "short", "half", "short"];

function Node({ node }: { node: TreeNode }) {
  const { direction } = useLocale();
  const Collapsed = direction === "rtl" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <AriaTreeItem id={node.id} textValue={node.label} isDisabled={node.isDisabled} className={slots.item}>
      <TreeItemContent>
        {({ hasChildItems, isExpanded }) => (
          <span className={slots.content}>
            {hasChildItems ? (
              <AriaButton slot="chevron" className={slots.chevron}>
                <span aria-hidden="true">{isExpanded ? <ChevronDownIcon /> : <Collapsed />}</span>
              </AriaButton>
            ) : (
              <span className={slots.spacer} aria-hidden="true" />
            )}
            {node.icon && (
              <span className={slots.icon} aria-hidden="true">
                {node.icon}
              </span>
            )}
            <span className={slots.label}>{node.label}</span>
          </span>
        )}
      </TreeItemContent>
      {node.children && <Collection items={node.children}>{(child) => <Node node={child} />}</Collection>}
    </AriaTreeItem>
  );
}

/** Nested items people expand and collapse. Arrow keys move, Right expands, Left collapses. See GUIDE.md. */
export function Tree({ items, state = "ready", loadingLabel = treeCopy.loading, loadingRows = 4, className, ...rest }: TreeProps) {
  const { className: root, ...data } = treeAttributes({});
  if (state === "loading")
    // A plain group, not a treegrid: a tree without items is invalid, and the items are not there yet.
    return (
      <div role="group" aria-label={rest["aria-label"]} aria-busy="true" {...data} className={cx(root, className)}>
        <span className="ds-visually-hidden">{loadingLabel}</span>
        {Array.from({ length: Math.max(1, loadingRows) }, (_, i) => (
          <div key={i} className={slots.item}>
            <span className={slots.content}>
              <span className={slots.spacer} />
              <span className={slots.icon}>
                <Skeleton shape="fill" />
              </span>
              <Skeleton role="body.md" lines={1} width={LABEL_WIDTHS[i % LABEL_WIDTHS.length]} />
            </span>
          </div>
        ))}
      </div>
    );
  return (
    <AriaTree {...rest} {...data} items={items} className={cx(root, className)}>
      {(node) => <Node node={node} />}
    </AriaTree>
  );
}
