"use client";
import type { ReactNode, Ref } from "react";
import { Button, Link } from "react-aria-components";
import { cx } from "../../lib/cx.js";
import { Skeleton } from "../skeleton/Skeleton.js";
import { cardAttributes, cardCopy, cardSlots, type CardVariantProps } from "./variants.js";

export interface CardProps extends CardVariantProps {
  /** The card's title; a pressable card needs one (or an aria-label) to be named. */
  title?: ReactNode;
  /** The title's heading level when the card is static or a link. Default 3. Pressable (onPress) cards have no heading. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** A short line above the title: the provider, the category. */
  eyebrow?: ReactNode;
  description?: ReactNode;
  /** An Image (or other media) shown edge to edge. */
  media?: ReactNode;
  /** Metadata at the bottom: rating, duration, price. */
  footer?: ReactNode;
  children?: ReactNode;
  /** Makes the whole card a link. */
  href?: string;
  target?: string;
  rel?: string;
  /** Makes the whole card a button. */
  onPress?: () => void;
  /** A pressable card that is the chosen one (a canvas's selected node): a light tint and a brand edge, announced as pressed. */
  isSelected?: boolean;
  isDisabled?: boolean;
  /** loading: the content is still loading; media, eyebrow and title stay (a title line stands in when there is none), body lines stand in for the rest, and the card is not pressable. Default ready. */
  state?: "ready" | "loading";
  /** Screen readers hear it after the title while state is loading. */
  loadingLabel?: string;
  /** Body lines shown while state is loading. Default 3. */
  loadingLines?: number;
  id?: string;
  "aria-label"?: string;
  className?: string;
  ref?: Ref<HTMLElement>;
  [data: `data-${string}`]: string | undefined;
}

/** A summary of one item. Static by default; a link with href; a button with onPress. */
export function Card({
  title,
  headingLevel = 3,
  eyebrow,
  description,
  media,
  footer,
  children,
  href,
  target,
  rel,
  onPress,
  isSelected,
  isDisabled,
  state = "ready",
  loadingLabel = cardCopy.loading,
  loadingLines = 3,
  appearance,
  layout,
  className,
  ref,
  ...rest
}: CardProps) {
  const { className: root, ...data } = cardAttributes({ appearance, layout });
  const loading = state === "loading";
  const pressable = !loading && (href !== undefined || onPress !== undefined);
  const Title = onPress !== undefined && href === undefined ? "span" : (`h${headingLevel}` as "h3");
  const Block = pressable ? "span" : "div";
  const content = (
    <>
      {media && <Block className={cardSlots.media}>{media}</Block>}
      <Block className={cardSlots.body}>
        {eyebrow && <span className={cardSlots.eyebrow}>{eyebrow}</span>}
        {title ? <Title className={cardSlots.title}>{title}</Title> : loading && <span className={cardSlots.title}><Skeleton role="title.md" lines={1} width="long" /></span>}
        {loading ? (
          <>
            <span className="ds-visually-hidden">{loadingLabel}</span>
            <span className={cardSlots.description}>
              <Skeleton role="body.md" lines={loadingLines} />
            </span>
          </>
        ) : (
          <>
            {description && <span className={cardSlots.description}>{description}</span>}
            {children && <Block className={cardSlots.content}>{children}</Block>}
            {footer && <Block className={cardSlots.footer}>{footer}</Block>}
          </>
        )}
      </Block>
    </>
  );
  const classes = cx(root, className);
  if (loading)
    return (
      <article ref={ref} {...rest} {...data} aria-busy="true" className={classes}>
        {content}
      </article>
    );
  if (href !== undefined)
    return (
      <Link ref={ref as Ref<HTMLAnchorElement>} {...rest} {...data} href={href} target={target} rel={rel} isDisabled={isDisabled} className={classes}>
        {content}
      </Link>
    );
  if (onPress)
    return (
      <Button
        ref={ref as Ref<HTMLButtonElement>}
        {...rest}
        {...data}
        onPress={onPress}
        isDisabled={isDisabled}
        aria-pressed={isSelected === undefined ? undefined : isSelected}
        data-selected={isSelected ? "" : undefined}
        className={classes}
      >
        {content}
      </Button>
    );
  return (
    <article ref={ref} {...rest} {...data} className={classes}>
      {content}
    </article>
  );
}
