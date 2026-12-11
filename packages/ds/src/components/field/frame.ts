"use client";
import { createContext, useContext, useState, type FocusEvent } from "react";
import {
  fieldAttributes,
  fieldDefaults,
  type FieldVariantProps,
} from "./variants.js";

/** The field variants an input exposes; float and label visibility are set by the input. */
export type FieldFrameVariants = Omit<
  FieldVariantProps,
  "float" | "labelVisibility"
>;

export interface FieldFrameOptions extends FieldFrameVariants {
  /** The caller's static states (data-ds-state); they go on the control box. */
  dsState?: string;
  /** Whether the control holds a value (raises a floating label). */
  filled?: boolean;
  /** Keep a floating label raised (multi-line inputs, date segments, open popovers). */
  raised?: boolean;
  /** The label is read by screen readers only (the input's labelHidden); it never floats. */
  labelHidden?: boolean;
}

/**
 * The size of every field inside, unless a field sets its own: a toolbar or filter row wraps its controls
 * in it so fields match the buttons beside them (a floating-label system's fields default to lg).
 */
export const FieldSizeContext =
  createContext<FieldFrameVariants["size"]>(undefined);
export const FieldSizeProvider = FieldSizeContext.Provider;

/** Field copy (the recipe's copy); props override it. */
export const fieldCopy = {
  required: "(required)",
  optional: "(optional)",
} as const;

/**
 * Root attributes for one field, and the control-box props. React Aria marks
 * hover and focus on the control box (a Group) itself; the frame only tracks
 * focus to raise a floating label, which must rise on any focus, not only a
 * keyboard one.
 */
export function useFieldFrame({
  appearance,
  placement,
  case: labelCase,
  size,
  dsState,
  filled,
  raised,
  labelHidden,
}: FieldFrameOptions) {
  const [focused, setFocused] = useState(false);
  const rowSize = useContext(FieldSizeContext);
  size = size ?? rowSize;
  const resolvedPlacement: string = placement ?? fieldDefaults.placement;
  const resolvedSize: string = size ?? fieldDefaults.size;
  // A floating label needs a large control's room; smaller controls keep the label above.
  const floating =
    !labelHidden && resolvedPlacement === "floating" && resolvedSize === "lg";
  const isRaised = Boolean(
    raised ||
    filled ||
    focused ||
    dsState?.split(/\s+/).includes("focusVisible"),
  );
  const { className, ...data } = fieldAttributes({
    appearance,
    placement,
    case: labelCase,
    size,
    float: isRaised ? "raised" : "rest",
    labelVisibility: labelHidden ? "hidden" : "shown",
  });
  return {
    floating,
    raised: isRaised,
    className,
    rootProps: data,
    controlProps: {
      "data-ds-state": dsState || undefined,
      onFocus: () => setFocused(true),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setFocused(false);
      },
    },
  };
}

/** Tracks whether an uncontrolled or controlled text value is non-empty. */
export function useFilled(
  value: string | undefined,
  defaultValue: string | undefined,
) {
  const [own, setOwn] = useState(defaultValue ?? "");
  const current = value ?? own;
  return { filled: current.length > 0, track: setOwn, value: current };
}
