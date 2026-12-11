import {
  Badge,
  Box,
  Card,
  Divider,
  Grid,
  Heading,
  Link,
  Stack,
  Stat,
  Surface,
  Text,
} from "@app/ds";
import { createElement, type ComponentType, type ReactNode } from "react";
import { deltaOf } from "../../kit/StatCard";
import { t, type MessageKey } from "../i18n";
import { ActionButton, usePress } from "./ActionButton";
import { useScreenHost } from "./context";
import { useAggregate } from "./data";
import type { BlockDescriptor } from "./registry";
import type { BlockNode, BlockType } from "./spec";

/** The deepest a node sits below its block's root (spec/screens.ts SCREEN_LIMITS.blockDepth). */
const MAX_DEPTH = 4;

/** A block's nodes by parent and slot, in the order the block lists them. */
export type BlockTree = ReadonlyMap<string, ReadonlyMap<string, readonly BlockNode[]>>;

/**
 * The nodes under each parent, slot by slot. A node whose parent is not in the block is left out, and so is
 * everything below it; the definition's rules refuse such a block before it compiles.
 */
export function blockTree(nodes: readonly BlockNode[]): BlockTree {
  const ids = new Set(nodes.map((n) => n.id));
  const tree = new Map<string, Map<string, BlockNode[]>>();
  for (const node of nodes) {
    if (node.parent !== "root" && !ids.has(node.parent)) continue;
    const slots = tree.get(node.parent) ?? new Map<string, BlockNode[]>();
    slots.set(node.slot, [...(slots.get(node.slot) ?? []), node]);
    tree.set(node.parent, slots);
  }
  return tree;
}

/**
 * A node's props as its descriptor declares them: each prop the descriptor names, set to one of its options. Any
 * other prop is dropped, so a stale definition never reaches a component with a value it does not take.
 */
export function descriptorProps(
  node: Pick<BlockNode, "props">,
  descriptor: BlockDescriptor | undefined,
): Record<string, string> {
  if (!descriptor) return {};
  return Object.fromEntries(
    Object.entries(node.props).filter(([prop, value]) =>
      descriptor.props[prop]?.options.some((o) => o.id === value),
    ),
  );
}

/** The containers: the props they hold other nodes in are their descriptor's `accepts` slots. */
const CONTAINERS: Partial<Record<BlockType, ComponentType<Record<string, unknown>>>> = {
  stack: Stack as ComponentType<Record<string, unknown>>,
  grid: Grid as ComponentType<Record<string, unknown>>,
  box: Box as ComponentType<Record<string, unknown>>,
  surface: Surface as ComponentType<Record<string, unknown>>,
  card: Card as ComponentType<Record<string, unknown>>,
  divider: Divider as ComponentType<Record<string, unknown>>,
};

const EMPHASIS = {
  filled: "primary",
  outlined: "secondary",
  text: "quiet",
} as const;

function OutputNode({ node, props }: { node: BlockNode; props: Record<string, string> }) {
  const bind = node.bind as Extract<BlockNode["bind"], { kind: "output" }>;
  const figure = useAggregate({ source: bind.source, output: bind.output });
  // A stat holds its label and the figure's place while it loads, so the block does not grow when it answers.
  if (figure.state === "loading" && node.type === "stat")
    return (
      <Stat
        {...props}
        label={t(bind.label as MessageKey)}
        state="loading"
        loadingDelta={bind.output !== "value"}
        loadingLabel={t("shell.screen.loading")}
      />
    );
  if (figure.state !== "ready" || figure.value === null) return null;
  const trend = {
    value: figure.value,
    previous: figure.previous,
    series: figure.series,
  };
  const delta = deltaOf(trend, figure.comparison, figure.format, figure.higherIsBetter);
  if (node.type === "stat")
    return (
      <Stat
        {...props}
        label={t(bind.label as MessageKey)}
        value={figure.format(figure.value)}
        {...(bind.output !== "value" && delta ? { delta } : {})}
      />
    );
  const text = bind.output === "change" ? delta?.value : figure.format(figure.value);
  return text ? <Text {...props}>{text}</Text> : null;
}

function LinkNode({ node, props }: { node: BlockNode; props: Record<string, string> }) {
  const bind = node.bind as Extract<BlockNode["bind"], { kind: "action" }>;
  const press = usePress(bind.action);
  if (!press) return null;
  const label = t(bind.label as MessageKey);
  return press.href ? (
    <Link
      {...props}
      href={press.href}
      {...(press.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {label}
    </Link>
  ) : (
    <Link {...props} onPress={press.onPress}>
      {label}
    </Link>
  );
}

function NodeView({
  node,
  tree,
  depth,
  inCard,
}: {
  node: BlockNode;
  tree: BlockTree;
  depth: number;
  inCard: boolean;
}): ReactNode {
  const { registry } = useScreenHost();
  if (depth > MAX_DEPTH) return null;
  const descriptor = registry.blocks[node.type];
  const props = descriptorProps(node, descriptor);
  const copy = node.bind.kind === "copy" ? t(node.bind.copy as MessageKey) : null;
  switch (node.type) {
    case "heading":
      return copy ? (
        <Heading level={inCard ? 3 : 2} {...props}>
          {copy}
        </Heading>
      ) : null;
    case "text":
      if (node.bind.kind === "output") return <OutputNode node={node} props={props} />;
      return copy ? <Text {...props}>{copy}</Text> : null;
    case "stat":
      return node.bind.kind === "output" ? <OutputNode node={node} props={props} /> : null;
    case "badge":
      return copy ? (
        <Badge {...props} kind="label">
          {copy}
        </Badge>
      ) : null;
    case "button":
      return node.bind.kind === "action" ? (
        <ActionButton
          action={node.bind.action}
          label={node.bind.label}
          emphasis={
            EMPHASIS[(props.emphasis as keyof typeof EMPHASIS | undefined) ?? "filled"] ?? "primary"
          }
        />
      ) : null;
    case "link":
      return node.bind.kind === "action" ? <LinkNode node={node} props={props} /> : null;
    case "image":
      // A block binds no picture source, so an image node has nothing to draw.
      return null;
    default: {
      const Container = CONTAINERS[node.type];
      if (!Container) return null;
      const slots = tree.get(node.id);
      const content = (slot: string) =>
        (slots?.get(slot) ?? []).map((child) => (
          <NodeView
            key={child.id}
            node={child}
            tree={tree}
            depth={depth + 1}
            inCard={inCard || node.type === "card"}
          />
        ));
      const named = Object.fromEntries(
        Object.keys(descriptor?.accepts ?? {})
          .filter((slot) => slot !== "children")
          .map((slot) => [slot, slots?.get(slot)?.length ? content(slot) : undefined]),
      );
      return createElement(Container, { ...props, ...named }, ...content("children"));
    }
  }
}

/**
 * A composed block: a flat node list drawn as nested design-system base components, each node in a slot its
 * parent's descriptor accepts, with its props and binding (copy, an aggregate output or a press). A press hidden
 * for this person leaves no gap; a figure draws once its source has an answer.
 */
export function BlockRenderer({ nodes }: { nodes: readonly BlockNode[] }): ReactNode {
  const tree = blockTree(nodes);
  return (
    <div className="screen-block" data-block="block">
      {(tree.get("root")?.get("children") ?? []).map((node) => (
        <NodeView key={node.id} node={node} tree={tree} depth={1} inCard={false} />
      ))}
    </div>
  );
}
