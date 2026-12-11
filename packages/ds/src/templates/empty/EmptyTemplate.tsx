import type { ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import { LinkButton } from "../../components/button/LinkButton.js";
import { Container } from "../../components/container/Container.js";
import { EmptyState } from "../../components/empty-state/EmptyState.js";
import { Heading } from "../../components/heading/Heading.js";
import { Text } from "../../components/text/Text.js";
import { cx } from "../../lib/cx.js";
import { emptyAttributes, emptySlots } from "./variants.js";

export interface EmptyTemplateAction {
  label: string;
  /** Where the action goes; renders a link styled as a button instead of a button. */
  href?: string;
  onPress?: () => void;
  icon?: ReactNode;
}

export interface EmptyTemplateProps {
  /** The page's title, e.g. "Saved courses" (the h1). */
  title: string;
  /** Show the title, or keep it for screen readers only when the empty state says enough. Default true. */
  showTitle?: boolean;
  /** A line under the visible title. */
  description?: ReactNode;
  /** What is missing, as a statement: "No saved courses yet". */
  emptyTitle: ReactNode;
  /** Why it is empty and what happens next. */
  body?: ReactNode;
  /** The illustration, when the system draws empty states with illustrations. */
  illustration?: ReactNode;
  /** The icon in the disc, when the system draws icons. */
  icon?: ReactNode;
  /** The one action that fills the page. */
  action: EmptyTemplateAction;
  className?: string;
}

/** A page with nothing in it yet: its title, why it is empty and the one action that fills it. */
export function EmptyTemplate({ title, showTitle = true, description, emptyTitle, body, illustration, icon, action, className }: EmptyTemplateProps) {
  const { className: root, ...data } = emptyAttributes({});
  return (
    <Container width="app" spacing="section" className={className}>
      <div {...data} className={cx(root)}>
        <div className={cx(emptySlots.header, !showTitle && "ds-visually-hidden")}>
          <Heading level={1} role="headline.lg" className={emptySlots.heading}>
            {title}
          </Heading>
          {description && showTitle && (
            <Text as="p" role="body.lg" tone="secondary">
              {description}
            </Text>
          )}
        </div>
        <div className={emptySlots.body}>
          <EmptyState
            size="page"
            headingLevel={2}
            title={emptyTitle}
            illustration={illustration}
            icon={icon}
            actions={
              action.href ? (
                <LinkButton leadingIcon={action.icon} href={action.href}>
                  {action.label}
                </LinkButton>
              ) : (
                <Button leadingIcon={action.icon} onPress={action.onPress}>
                  {action.label}
                </Button>
              )
            }
          >
            {body}
          </EmptyState>
        </div>
      </div>
    </Container>
  );
}
