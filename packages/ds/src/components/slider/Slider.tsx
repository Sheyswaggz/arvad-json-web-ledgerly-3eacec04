"use client";
import { useEffect, useRef, type ReactNode, type Ref } from "react";
import {
  Label,
  Slider as AriaSlider,
  SliderFill,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  VisuallyHidden,
  type SliderProps as AriaSliderProps,
} from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { sliderAttributes, sliderSlots } from "./variants.js";

export interface SliderProps<T extends number | number[]> extends Omit<
  AriaSliderProps<T>,
  "className" | "style" | "children"
> {
  /** The visible label. */
  label: ReactNode;
  /** Reads the label to screen readers only, where something on screen already names the field; it still names the control. */
  labelHidden?: boolean;
  /** Names each thumb of a range slider; defaults to Minimum and Maximum. */
  thumbLabels?: string[];
  /** Static thumb states for docs: hovered, focusVisible. */
  "data-ds-state"?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const COPY = { minimum: "Minimum", maximum: "Maximum" } as const;

/** Picks a value, or a range with two thumbs, on a scale. */
export function Slider<T extends number | number[]>({
  label,
  labelHidden,
  thumbLabels,
  className,
  ref,
  "data-ds-state": dsState,
  ...rest
}: SliderProps<T>) {
  const { className: root, ...data } = sliderAttributes({});
  // React Aria disables the thumbs' inputs but not the group, so the label and
  // the value would not read as inactive; mark the whole slider disabled.
  const group = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (rest.isDisabled) group.current?.setAttribute("aria-disabled", "true");
    else group.current?.removeAttribute("aria-disabled");
  }, [rest.isDisabled]);
  const setRef = (el: HTMLDivElement | null) => {
    group.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  return (
    <AriaSlider
      ref={setRef}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      <div className={sliderSlots.header}>
        {labelHidden ? (
          <VisuallyHidden>
            <Label className={sliderSlots.label}>{label}</Label>
          </VisuallyHidden>
        ) : (
          <Label className={sliderSlots.label}>{label}</Label>
        )}
        <SliderOutput className={sliderSlots.output} />
      </div>
      <SliderTrack className={sliderSlots.track}>
        {({ state }) => (
          <>
            <span className={sliderSlots.rail} aria-hidden="true" />
            <SliderFill className={sliderSlots.fill}>
              <span className={sliderSlots.fillBar} aria-hidden="true" />
            </SliderFill>
            {state.values.map((_, index) => (
              <SliderThumb
                key={index}
                index={index}
                aria-label={
                  state.values.length > 1
                    ? (thumbLabels?.[index] ??
                      (index === 0 ? COPY.minimum : COPY.maximum))
                    : undefined
                }
                className={sliderSlots.thumb}
                data-ds-state={dsState}
              >
                <span className={sliderSlots.knob} />
              </SliderThumb>
            ))}
          </>
        )}
      </SliderTrack>
    </AriaSlider>
  );
}
