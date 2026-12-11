"use client";
import type { ReactNode, Ref } from "react";
import { Button, Disclosure as AriaDisclosure, DisclosurePanel, Heading, type DisclosureProps as AriaDisclosureProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { ChevronDownIcon, ChevronUpIcon } from "../../icons/index.js";
import { disclosureAttributes, disclosureSlots, type DisclosureVariantProps } from "./variants.js";

export interface DisclosureProps extends Omit<AriaDisclosureProps, "className" | "style" | "children">, DisclosureVariantProps {
  title: ReactNode;
  children: ReactNode;
  /** The heading level around the trigger. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Showcase and QA: a static state shown on the trigger (hovered, pressed, focusVisible). */
  "data-ds-state"?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One section that shows and hides under a heading button. */
export function Disclosure({ title, children, headingLevel = 3, appearance, "data-ds-state": dsState, className, ref, ...rest }: DisclosureProps) {
  const { className: root, ...data } = disclosureAttributes({ appearance });
  return (
    <AriaDisclosure ref={ref} {...rest} {...data} className={cx(root, className)}>
      {({ isExpanded }) => (
        <>
          <Heading level={headingLevel} className={disclosureSlots.heading}>
            <Button slot="trigger" data-ds-state={dsState} className={disclosureSlots.trigger}>
              <span className={disclosureSlots.title}>{title}</span>
              <span className={disclosureSlots.icon} aria-hidden="true">
                {isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
              </span>
            </Button>
          </Heading>
          <DisclosurePanel className={disclosureSlots.panel}>{children}</DisclosurePanel>
        </>
      )}
    </AriaDisclosure>
  );
}
