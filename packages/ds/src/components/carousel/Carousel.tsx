"use client";
import { Children, useState, type ReactNode, type Ref } from "react";
import { useLocale } from "react-aria-components";
import { ArrowLeftIcon, ArrowRightIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { IconButton } from "../icon-button/IconButton.js";
import { carouselAttributes, carouselCopy, carouselSlots as slots } from "./variants.js";

export interface CarouselProps {
  /** Names the carousel ("Photos of the finished kitchen"). */
  "aria-label": string;
  /** The slides, one child each. */
  children: ReactNode;
  /** The slide shown first (0-based). */
  defaultIndex?: number;
  className?: string;
  ref?: Ref<HTMLElement>;
}

const fill = (template: string, values: Record<string, number>) => template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

/** Slides shown one at a time with Previous and Next; nothing moves on its own. See GUIDE.md. */
export function Carousel({ children, defaultIndex = 0, className, ref, ...rest }: CarouselProps) {
  const { className: root, ...data } = carouselAttributes({});
  const slides = Children.toArray(children);
  const count = slides.length;
  const [index, setIndex] = useState(Math.min(Math.max(defaultIndex, 0), Math.max(count - 1, 0)));
  const { direction } = useLocale();
  const [Back, Forward] = direction === "rtl" ? [ArrowRightIcon, ArrowLeftIcon] : [ArrowLeftIcon, ArrowRightIcon];
  return (
    <section ref={ref} {...rest} {...data} aria-roledescription={carouselCopy.carousel} className={cx(root, className)}>
      <div className={slots.controls}>
        {/* The buttons wrap rather than disable, so focus never lands on a disabled button. */}
        <IconButton label={carouselCopy.previous} onPress={() => setIndex((index - 1 + count) % count)}>
          <Back />
        </IconButton>
        <IconButton label={carouselCopy.next} onPress={() => setIndex((index + 1) % count)}>
          <Forward />
        </IconButton>
        <span className={slots.counter}>{fill(carouselCopy.position, { index: index + 1, count })}</span>
      </div>
      {/* Announced when the person moves to another slide; nothing moves on its own. */}
      <div className={slots.viewport} aria-live="polite">
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription={carouselCopy.slide}
            aria-label={fill(carouselCopy.position, { index: i + 1, count })}
            hidden={i !== index}
            inert={i !== index}
            className={slots.slide}
          >
            {slide}
          </div>
        ))}
      </div>
    </section>
  );
}
