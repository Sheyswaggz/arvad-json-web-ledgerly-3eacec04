"use client";
import { createContext, useContext, type ReactNode, type Ref } from "react";
import { Button, Disclosure, DisclosureGroup, DisclosurePanel, Heading, type DisclosureGroupProps, type DisclosureProps } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { ChevronDownIcon, ChevronUpIcon } from "../../icons/index.js";
import { accordionAttributes, accordionSlots, type AccordionVariantProps } from "./variants.js";

type HeadingLevel = 2 | 3 | 4 | 5 | 6;
const Level = createContext<HeadingLevel>(3);

export interface AccordionProps extends Omit<DisclosureGroupProps, "className" | "style" | "children">, AccordionVariantProps {
  children: ReactNode;
  /** The heading level of every item's trigger. Default 3. */
  headingLevel?: HeadingLevel;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A group of sections; one open at a time unless allowsMultipleExpanded. */
export function Accordion({ appearance, headingLevel = 3, children, className, ref, ...rest }: AccordionProps) {
  const { className: root, ...data } = accordionAttributes({ appearance });
  return (
    <Level.Provider value={headingLevel}>
      <DisclosureGroup ref={ref} {...rest} {...data} className={cx(root, className)}>
        {children}
      </DisclosureGroup>
    </Level.Provider>
  );
}

export interface AccordionItemProps extends Omit<DisclosureProps, "className" | "style" | "children"> {
  title: ReactNode;
  children: ReactNode;
  /** Showcase and QA: a static state shown on the trigger (hovered, pressed, focusVisible). */
  "data-ds-state"?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One section of an Accordion. Give it an id to control it through expandedKeys. */
export function AccordionItem({ title, children, "data-ds-state": dsState, className, ref, ...rest }: AccordionItemProps) {
  const level = useContext(Level);
  return (
    <Disclosure ref={ref} {...rest} className={cx(accordionSlots.item, className)}>
      {({ isExpanded }) => (
        <>
          <Heading level={level} className={accordionSlots.heading}>
            <Button slot="trigger" data-ds-state={dsState} className={accordionSlots.trigger}>
              <span className={accordionSlots.title}>{title}</span>
              <span className={accordionSlots.icon} aria-hidden="true">
                {isExpanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
              </span>
            </Button>
          </Heading>
          <DisclosurePanel className={accordionSlots.panel}>{children}</DisclosurePanel>
        </>
      )}
    </Disclosure>
  );
}
