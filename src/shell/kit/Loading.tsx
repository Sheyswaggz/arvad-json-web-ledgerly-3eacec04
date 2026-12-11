import { Card, Container, Skeleton, Stack, type SkeletonWidth, type TextRole } from "@app/ds";
import type { ReactNode } from "react";
import "./Loading.css";

/**
 * How long a load runs before its skeleton shows (research/ui-quality.md §4): the design system's page-wide wait,
 * which every `Skeleton` keeps on its own, so a faster answer never flashes one.
 */
export { LOADING_DELAY_MS } from "@app/ds";

/**
 * A region that is loading: marked busy and named for screen readers by `label`; its skeletons show after the
 * design system's delay. With `pending` false it renders its children alone, so a screen keeps one element whether
 * loading or not.
 */
export function Loading({
  pending = true,
  label,
  className,
  children,
}: {
  pending?: boolean;
  /** "Loading <what>", from the copy catalogue. */
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className} aria-busy={pending || undefined}>
      {pending && (
        <span role="status" className="ds-visually-hidden">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

/** The text roles a skeleton line can stand in for: the design system's type roles. */
export type LineRole = TextRole;

const WIDTHS: Record<"xs" | "sm" | "md" | "lg" | "full", SkeletonWidth> = {
  xs: "short",
  sm: "short",
  md: "half",
  lg: "long",
  full: "full",
};

/** One line of text still loading: the design system's skeleton line of `role`, `width` of its column. */
export function SkeletonLine({
  role = "body.md",
  width = "full",
}: {
  role?: LineRole;
  width?: keyof typeof WIDTHS;
}) {
  return <Skeleton lines={1} role={role} width={WIDTHS[width]} />;
}

/** A card of loading rows: each row a primary and a secondary line, as a list card reads once loaded. */
export function SkeletonCard({ title, rows = 4 }: { title?: string; rows?: number }) {
  return (
    <Card title={title} headingLevel={2}>
      <Stack gap="md">
        {!title && <SkeletonLine role="title.md" width="sm" />}
        {Array.from({ length: rows }, (_, i) => (
          <Stack key={i} gap="xs">
            <SkeletonLine role="label.lg" width={i % 2 ? "md" : "lg"} />
            <SkeletonLine role="caption" width="xs" />
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}

/**
 * A page still loading, for the router's pending state: the title bar where every page's header sits, in the
 * page container's width and spacing. What the page holds below it is not known yet, so nothing else is drawn.
 */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <Container width="app" spacing="section">
      <Loading label={label}>
        <Stack gap="lg" data-route-pending="">
          <Stack gap="sm">
            <SkeletonLine role="headline.lg" width="sm" />
            <SkeletonLine role="body.md" width="md" />
          </Stack>
        </Stack>
      </Loading>
    </Container>
  );
}
