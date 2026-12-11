"use client";
import type { FocusEventHandler, ReactNode, Ref } from "react";
import {
  Button as AriaButton,
  FieldError,
  Group,
  Label,
  Text,
  VisuallyHidden,
  type ButtonProps as AriaButtonProps,
  type ValidationResult,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { ErrorCircleIcon } from "../../icons/index.js";
import { fieldCopy } from "./frame.js";

/** The field frame, for a field built outside the catalogue (a rich-text editor) that should look and behave like the rest. */
export {
  FieldSizeProvider,
  useFieldFrame,
  useFilled,
  type FieldFrameOptions,
  type FieldFrameVariants,
} from "./frame.js";
import { fieldSlots } from "./variants.js";

export type NecessityIndicator = "icon" | "label";

/** The props every labelled input shares. */
export interface FieldTextProps {
  /** The visible label that names the value. */
  label: ReactNode;
  /**
   * Reads the label to screen readers only, where something on screen already names the field (a column
   * heading, a row's day name). The label still names the control; it takes no room and never floats.
   */
  labelHidden?: boolean;
  /** Help that explains the format or purpose, shown below the control. */
  description?: ReactNode;
  /** The error shown when the field is invalid; a function receives React Aria's validation result. */
  errorMessage?: ReactNode | ((validation: ValidationResult) => ReactNode);
  /** icon: an asterisk on required fields; label: "(required)" or "(optional)" after every label. */
  necessityIndicator?: NecessityIndicator;
  /** Overrides the "(required)" text of the label indicator. */
  requiredText?: string;
  /** Overrides the "(optional)" text of the label indicator. */
  optionalText?: string;
}

export interface FieldNecessityProps {
  isRequired?: boolean;
  necessityIndicator?: NecessityIndicator;
  requiredText?: string;
  optionalText?: string;
}

export function FieldNecessity({
  isRequired,
  necessityIndicator = "icon",
  requiredText,
  optionalText,
}: FieldNecessityProps) {
  if (necessityIndicator === "label")
    return (
      <span className={fieldSlots.necessity}>
        {isRequired
          ? (requiredText ?? fieldCopy.required)
          : (optionalText ?? fieldCopy.optional)}
      </span>
    );
  // The asterisk is decoration: the input itself is announced as required.
  return isRequired ? (
    <span className={fieldSlots.necessity} aria-hidden="true">
      *
    </span>
  ) : null;
}

/** A field's label with its necessity indicator; visuallyHidden keeps it for screen readers only. */
export function FieldLabel({
  children,
  visuallyHidden,
  ...necessity
}: FieldNecessityProps & { children: ReactNode; visuallyHidden?: boolean }) {
  const label = (
    <Label className={fieldSlots.label}>
      <span>{children}</span>
      <FieldNecessity {...necessity} />
    </Label>
  );
  return visuallyHidden ? <VisuallyHidden>{label}</VisuallyHidden> : label;
}

/** The label of a group of choices (radio and checkbox groups). */
export function FieldLegend({
  children,
  elementType = "span",
  visuallyHidden,
  ...necessity
}: FieldNecessityProps & {
  children: ReactNode;
  /** "label" when the legend names a single input (code fields). */
  elementType?: "span" | "label";
  /** Keeps the legend for screen readers only. */
  visuallyHidden?: boolean;
}) {
  const legend = (
    <Label className={fieldSlots.legend} elementType={elementType}>
      <span>{children}</span>
      <FieldNecessity {...necessity} />
    </Label>
  );
  return visuallyHidden ? <VisuallyHidden>{legend}</VisuallyHidden> : legend;
}

interface FieldControlProps {
  children: ReactNode;
  /** Announce the box as a labelled group (number fields, date pickers); otherwise it is presentational. */
  group?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  "data-ds-state"?: string;
  onFocus?: FocusEventHandler<HTMLElement>;
  onBlur?: FocusEventHandler<HTMLElement>;
}

/**
 * The control box: border, fill and the input with its adornments. A React
 * Aria Group, so it carries hovered and focus-within for the recipe; number
 * fields and date pickers also read their group context from it.
 */
export function FieldControl({
  children,
  group,
  className,
  ...rest
}: FieldControlProps) {
  return (
    <Group
      {...(group ? {} : { role: "presentation" as const })}
      {...rest}
      className={cx(fieldSlots.control, className)}
    >
      {children}
    </Group>
  );
}

/** A decorative icon at the start or end of the control. */
export function FieldAdornment({ children }: { children: ReactNode }) {
  return (
    <span className={fieldSlots.adornment} aria-hidden="true">
      {children}
    </span>
  );
}

export interface FieldActionProps extends Omit<
  AriaButtonProps,
  "className" | "style" | "children"
> {
  children: ReactNode;
  className?: string;
}

/** A small icon button inside the control (clear, reveal, open). Name it with aria-label. */
export function FieldAction({
  children,
  className,
  ...rest
}: FieldActionProps) {
  return (
    <AriaButton {...rest} className={cx(fieldSlots.action, className)}>
      {children}
    </AriaButton>
  );
}

/** The description and error below the control; the error carries an icon, never colour alone. */
export function FieldHelp({
  description,
  errorMessage,
  aside,
}: Pick<FieldTextProps, "description" | "errorMessage"> & {
  /** Shown at the end of the description row (a character count). */
  aside?: ReactNode;
}) {
  const text = description && (
    <Text slot="description" className={fieldSlots.description}>
      {description}
    </Text>
  );
  return (
    <>
      {aside ? (
        <div className={fieldSlots.footer}>
          {text || <span />}
          {aside}
        </div>
      ) : (
        text
      )}
      <FieldError className={fieldSlots.error}>
        {(validation) => {
          const message =
            typeof errorMessage === "function"
              ? errorMessage(validation)
              : errorMessage;
          return (
            <>
              <span className={fieldSlots.errorIcon} aria-hidden="true">
                <ErrorCircleIcon />
              </span>
              <span>{message ?? validation.validationErrors.join(" ")}</span>
            </>
          );
        }}
      </FieldError>
    </>
  );
}
