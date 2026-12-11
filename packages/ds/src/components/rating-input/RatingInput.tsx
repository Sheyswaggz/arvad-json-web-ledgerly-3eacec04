"use client";
import { useState } from "react";
import {
  Label,
  Radio,
  RadioGroup,
  VisuallyHidden,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import {
  ratingInputAttributes,
  ratingInputCopy,
  ratingInputSlots as slots,
} from "./variants.js";

const STAR =
  "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.05 1.1-6.5-4.7-4.6 6.5-.95z";

export interface RatingInputProps {
  /** The visible label: what is being rated. */
  label: string;
  /** Reads the label to screen readers only, where something on screen already names the field; it still names the control. */
  labelHidden?: boolean;
  /** Stars, default 5. */
  max?: number;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  isDisabled?: boolean;
  isRequired?: boolean;
  /** The field's name, for a form. */
  name?: string;
  className?: string;
}

/** A score chosen with stars: a radio group whose stars are named "4 of 5 stars". See GUIDE.md. */
export function RatingInput({
  label,
  labelHidden,
  max = 5,
  value,
  defaultValue,
  onChange,
  className,
  ...rest
}: RatingInputProps) {
  const { className: root, ...data } = ratingInputAttributes({});
  const [own, setOwn] = useState(defaultValue ?? 0);
  const current = value ?? own;
  return (
    <RadioGroup
      {...rest}
      {...data}
      orientation="horizontal"
      value={current ? String(current) : null}
      onChange={(v) => {
        const n = Number(v);
        setOwn(n);
        onChange?.(n);
      }}
      className={cx(root, className)}
    >
      {labelHidden ? (
        <VisuallyHidden>
          <Label className={slots.label}>{label}</Label>
        </VisuallyHidden>
      ) : (
        <Label className={slots.label}>{label}</Label>
      )}
      <div className={slots.stars}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <Radio
            key={n}
            value={String(n)}
            aria-label={ratingInputCopy.star
              .replace("{value}", String(n))
              .replace("{max}", String(max))}
            className={slots.star}
          >
            <svg
              className={slots.starIcon}
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                className={n <= current ? slots.starFill : slots.starEmpty}
                d={STAR}
              />
            </svg>
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}
