import type { HTMLAttributes, ReactNode, Ref } from "react";
import {
  CompassIcon,
  ErrorCircleIcon,
  LockIcon,
  WifiOffIcon,
} from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import {
  errorStateAttributes,
  errorStateCopy,
  errorStateDefaults,
  errorStateSlots,
  type ErrorStateVariantProps,
} from "./variants.js";

export type ErrorStateKind = "error" | "offline" | "notFound" | "forbidden";

const ICONS = {
  error: ErrorCircleIcon,
  offline: WifiOffIcon,
  notFound: CompassIcon,
  forbidden: LockIcon,
} as const;

const COPY = (kind: ErrorStateKind) => ({
  title: errorStateCopy[`${kind}.title`],
  body: errorStateCopy[`${kind}.body`],
});

export interface ErrorStateProps
  extends
    Omit<
      HTMLAttributes<HTMLElement>,
      "className" | "style" | "children" | "title" | "role"
    >,
    Omit<ErrorStateVariantProps, "art"> {
  /** Which failure: picks the icon and the default title and body. */
  kind?: ErrorStateKind;
  /** Overrides the kind's default title. */
  title?: ReactNode;
  /** Overrides the kind's default body. */
  children?: ReactNode;
  /** A reference support can look up, such as "Error ID 7F3A-21". */
  detail?: ReactNode;
  /** The recovery actions; usually one Button such as "Try again". */
  actions?: ReactNode;
  /** The illustration, when the system draws error states with illustrations. */
  illustration?: ReactNode;
  /** Announce the error when it replaces content after an action (it gets role="alert"). */
  announce?: boolean;
  headingLevel?: 1 | 2 | 3 | 4;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** What a region or page shows when its content failed. See GUIDE.md. */
export function ErrorState({
  size,
  kind = "error",
  title,
  children,
  detail,
  actions,
  illustration,
  announce,
  headingLevel = 2,
  className,
  ref,
  ...rest
}: ErrorStateProps) {
  const { className: root, ...data } = errorStateAttributes({ size });
  const art = errorStateDefaults.art as string;
  const Icon = ICONS[kind];
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      ref={ref}
      role={announce ? "alert" : undefined}
      {...rest}
      {...data}
      className={cx(root, className)}
    >
      {art !== "none" && (
        <div className={errorStateSlots.art}>
          {art === "illustration" && illustration ? (
            <div className={errorStateSlots.illustration}>{illustration}</div>
          ) : (
            <span className={errorStateSlots.icon} aria-hidden="true">
              <Icon />
            </span>
          )}
        </div>
      )}
      <Heading className={errorStateSlots.title}>
        {title ?? COPY(kind).title}
      </Heading>
      <p className={errorStateSlots.body}>{children ?? COPY(kind).body}</p>
      {detail && <p className={errorStateSlots.detail}>{detail}</p>}
      {actions && <div className={errorStateSlots.actions}>{actions}</div>}
    </section>
  );
}
