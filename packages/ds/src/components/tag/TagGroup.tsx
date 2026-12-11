"use client";
import { createContext, useContext, type ReactNode, type Ref } from "react";
import {
  Button,
  Label,
  Tag as AriaTag,
  TagGroup as AriaTagGroup,
  TagList,
  Text,
  type TagGroupProps as AriaTagGroupProps,
  type TagListProps,
  type TagProps as AriaTagProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { CheckIcon, CloseIcon } from "../../icons/index.js";
import { tagAttributes, tagSlots, type TagVariantProps } from "./variants.js";

const RemoveLabel = createContext("Remove");

export interface TagGroupProps<T extends object> extends Omit<AriaTagGroupProps, "className" | "style" | "children">, TagVariantProps {
  /** The visible group label. Pass aria-label instead when there is none. */
  label?: ReactNode;
  description?: ReactNode;
  items?: Iterable<T>;
  children: ReactNode | ((item: T) => ReactNode);
  renderEmptyState?: TagListProps<T>["renderEmptyState"];
  /** The remove buttons' accessible name. */
  removeLabel?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A group of tags; selectable with selectionMode, removable with onRemove. */
export function TagGroup<T extends object>({
  label,
  description,
  items,
  children,
  renderEmptyState,
  removeLabel = "Remove",
  appearance,
  size,
  className,
  ref,
  ...rest
}: TagGroupProps<T>) {
  const { className: root, ...data } = tagAttributes({ appearance, size });
  return (
    <RemoveLabel.Provider value={removeLabel}>
      <AriaTagGroup ref={ref} {...rest} {...data} className={cx(root, className)}>
        {label && <Label className={tagSlots.label}>{label}</Label>}
        <TagList items={items} renderEmptyState={renderEmptyState} className={tagSlots.list}>
          {children}
        </TagList>
        {description && (
          <Text slot="description" className={tagSlots.description}>
            {description}
          </Text>
        )}
      </AriaTagGroup>
    </RemoveLabel.Provider>
  );
}

export interface TagProps extends Omit<AriaTagProps, "className" | "style" | "children"> {
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One tag inside a TagGroup. */
export function Tag({ children, textValue, className, ref, ...rest }: TagProps) {
  const removeLabel = useContext(RemoveLabel);
  return (
    <AriaTag
      ref={ref}
      textValue={textValue ?? (typeof children === "string" ? children : undefined)}
      {...rest}
      className={cx(tagSlots.tag, className)}
    >
      {({ allowsRemoving }) => (
        <>
          <span className={tagSlots.check} aria-hidden="true">
            <CheckIcon />
          </span>
          <span className={tagSlots.text}>{children}</span>
          {allowsRemoving && (
            <Button slot="remove" aria-label={removeLabel} className={tagSlots.remove}>
              <CloseIcon />
            </Button>
          )}
        </>
      )}
    </AriaTag>
  );
}
