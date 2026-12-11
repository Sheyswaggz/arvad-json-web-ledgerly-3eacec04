"use client";
import type { ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import { Container } from "../../components/container/Container.js";
import { ErrorState } from "../../components/error-state/ErrorState.js";
import { Link } from "../../components/link/Link.js";
import { RefreshIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { serverErrorAttributes, serverErrorCopy, serverErrorSlots } from "./variants.js";

export interface ServerErrorTemplateProps {
  /** What failed; defaults to the error state's own title. */
  title?: ReactNode;
  /** What it means and what to do; defaults to the error state's own body. */
  body?: ReactNode;
  /** The reference support can look up, e.g. "7F3A-21"; shown after the "Error ID" label. */
  reference?: string;
  illustration?: ReactNode;
  /** The one recovery action: reload what failed. */
  onRetry: () => void;
  /** An optional way out, such as the status page or the help centre. */
  secondaryLink?: { label: string; href: string; isExternal?: boolean };
  labels?: Partial<Record<keyof typeof serverErrorCopy, string>>;
  className?: string;
}

/** A full 500 page body: what failed, the error reference and one recovery action. */
export function ServerErrorTemplate({ title, body, reference, illustration, onRetry, secondaryLink, labels, className }: ServerErrorTemplateProps) {
  const copy = { ...serverErrorCopy, ...labels };
  const { className: root, ...data } = serverErrorAttributes({});
  return (
    <Container width="content" {...data} className={cx(root, className)}>
      <ErrorState
        kind="error"
        size="page"
        headingLevel={1}
        title={title}
        illustration={illustration}
        detail={reference ? `${copy.reference} ${reference}` : undefined}
        actions={
          <div className={serverErrorSlots.actions}>
            <Button leadingIcon={<RefreshIcon />} onPress={onRetry}>
              {copy.retry}
            </Button>
            {secondaryLink && (
              <Link href={secondaryLink.href} isExternal={secondaryLink.isExternal}>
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
