"use client";
import type { ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import { Container } from "../../components/container/Container.js";
import { ErrorState } from "../../components/error-state/ErrorState.js";
import { Link } from "../../components/link/Link.js";
import { RefreshIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { errorAttributes, errorCopy, errorSlots } from "./variants.js";

export interface ErrorTemplateProps {
  /** What failed, as a statement; defaults to the error state's own title. */
  title?: ReactNode;
  /** Why, and what to do next; defaults to the error state's own body. */
  body?: ReactNode;
  /** The illustration, when the system draws error states with illustrations. */
  illustration?: ReactNode;
  /** The one recovery action: retrying what failed. */
  onRetry: () => void;
  /** An optional way out beside the retry, such as "Back to my courses". */
  secondaryLink?: { label: string; href: string };
  labels?: Partial<Record<keyof typeof errorCopy, string>>;
  className?: string;
}

/** A page whose content failed to load: the error, what to do, and one recovery action. */
export function ErrorTemplate({ title, body, illustration, onRetry, secondaryLink, labels, className }: ErrorTemplateProps) {
  const copy = { ...errorCopy, ...labels };
  const { className: root, ...data } = errorAttributes({});
  return (
    <Container width="content" {...data} className={cx(root, className)}>
      <ErrorState
        kind="error"
        size="page"
        headingLevel={1}
        title={title}
        illustration={illustration}
        actions={
          <div className={errorSlots.actions}>
            <Button leadingIcon={<RefreshIcon />} onPress={onRetry}>
              {copy.retry}
            </Button>
            {secondaryLink && (
              <Link href={secondaryLink.href}>
                {secondaryLink.label}
              </Link>
            )}
          </div>
        }
      >
        {body}
      </ErrorState>
    </Container>
  );
}
