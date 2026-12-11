"use client";
import { useId, type ReactNode } from "react";
import { Button } from "../../components/button/Button.js";
import {
  buttonOptions,
  type ButtonEmphasis,
} from "../../components/button/variants.js";
import { Card } from "../../components/card/Card.js";
import { Container } from "../../components/container/Container.js";
import { Grid } from "../../components/grid/Grid.js";
import { Heading } from "../../components/heading/Heading.js";
import { Image } from "../../components/image/Image.js";
import { Link } from "../../components/link/Link.js";
import { ProgressBar } from "../../components/progress-bar/ProgressBar.js";
import { Stat, type StatDelta } from "../../components/stat/Stat.js";
import { Text } from "../../components/text/Text.js";
import {
  Timeline,
  type TimelineEvent,
} from "../../components/timeline/Timeline.js";
import { cx } from "../../lib/cx.js";
import {
  dashboardAttributes,
  dashboardCopy,
  dashboardSlots,
} from "./variants.js";

const SECONDARY = ((["tonal", "outlined"] as const).find((e) =>
  (buttonOptions.emphasis as readonly string[]).includes(e),
) ?? "text") as ButtonEmphasis;

export interface DashboardTemplateAction {
  label: string;
  onPress?: () => void;
  icon?: ReactNode;
}

export interface DashboardTemplateStat {
  id: string;
  label: string;
  value: string;
  delta?: StatDelta;
  description?: string;
}

export interface DashboardTemplateCard {
  id: string;
  title: string;
  eyebrow?: string;
  description?: string;
  href?: string;
  image?: { src: string; alt: string };
  /** 0–100: shows a progress bar (course progress, goal progress). */
  progress?: number;
  progressLabel?: string;
  footer?: ReactNode;
}

export interface DashboardTemplateProps {
  title: string;
  /** A line under the title: a greeting, the date range. */
  description?: ReactNode;
  /** The main action first, then at most one secondary action. */
  actions?: DashboardTemplateAction[];
  /** Names the stat row for assistive technology. */
  statsLabel: string;
  stats: DashboardTemplateStat[];
  cardsTitle: string;
  cards: DashboardTemplateCard[];
  /** The "view all" link after the card grid. */
  cardsHref?: string;
  activityTitle: string;
  activity: TimelineEvent[];
  activityHref?: string;
  /** loading shows skeletons in place of figures, cards and activity. */
  state?: "ready" | "loading";
  labels?: Partial<Record<keyof typeof dashboardCopy, string>>;
  className?: string;
}

/** A signed-in home: page header, stat row, card grid and recent activity. */
export function DashboardTemplate({
  title,
  description,
  actions = [],
  statsLabel,
  stats,
  cardsTitle,
  cards,
  cardsHref,
  activityTitle,
  activity,
  activityHref,
  state = "ready",
  labels,
  className,
}: DashboardTemplateProps) {
  const copy = { ...dashboardCopy, ...labels };
  const { className: root, ...data } = dashboardAttributes({});
  const loading = state === "loading";
  const id = useId();
  return (
    <Container width="app" spacing="section" className={className}>
      <div {...data} className={cx(root)} aria-busy={loading || undefined}>
        {loading && (
          <span className="ds-visually-hidden" role="status">
            {copy.loading}
          </span>
        )}
        <div className={dashboardSlots.header}>
          <div className={dashboardSlots.intro}>
            <Heading level={1} role="headline.lg" className={dashboardSlots.heading}>
              {title}
            </Heading>
            {description && (
              <Text as="p" tone="secondary" role="body.lg">
                {description}
              </Text>
            )}
          </div>
          {actions.length > 0 && (
            <div className={dashboardSlots.actions}>
              {actions.map((a, i) => (
                <Button
                  key={a.label}
                  emphasis={i === 0 ? "filled" : SECONDARY}
                  leadingIcon={a.icon}
                  onPress={a.onPress}
                >
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </div>

        <Grid as="ul" columns="2/4" gap="md" aria-label={statsLabel}>
          {stats.map(
            (s) => (
              <li key={s.id}>
                <Card>
                  <Stat
                    label={s.label}
                    value={s.value}
                    delta={s.delta}
                    description={s.description}
                    state={state}
                  />
                </Card>
              </li>
            ),
          )}
        </Grid>

        <div className={dashboardSlots.split}>
          <section
            className={dashboardSlots.main}
            aria-labelledby={`${id}-cards`}
          >
            <Heading level={2} className={dashboardSlots.heading} role="headline.sm" id={`${id}-cards`}>
              {cardsTitle}
            </Heading>
            <Grid as="ul" columns="1/2" gap="md">
              {cards.map((c) => (
                <li key={c.id}>
                  {loading ? (
                    <Card
                      state="loading"
                      loadingLines={2}
                      media={c.image && <Image state="loading" alt="" ratio="wide" corner="none" />}
                    />
                  ) : (
                    <Card
                      href={c.href}
                      eyebrow={c.eyebrow}
                      title={c.title}
                      description={c.description}
                      media={
                        c.image && (
                          <Image
                            src={c.image.src}
                            alt={c.image.alt}
                            ratio="wide"
                            corner="none"
                            loading="eager"
                          />
                        )
                      }
                      footer={c.footer}
                    >
                      {c.progress !== undefined && (
                        <ProgressBar
                          value={c.progress}
                          {...(c.progressLabel ? { label: c.progressLabel } : { "aria-label": c.title })}
                          size="sm"
                        />
                      )}
                    </Card>
                  )}
                </li>
              ))}
            </Grid>
            {cardsHref && !loading && (
              <Text as="p">
                <Link href={cardsHref}>{copy.viewAll}</Link>
              </Text>
            )}
          </section>

          <aside
            className={dashboardSlots.aside}
            aria-labelledby={`${id}-activity`}
          >
            <Card
              title={<span id={`${id}-activity`}>{activityTitle}</span>}
              headingLevel={2}
            >
              <Timeline
                events={activity}
                aria-label={activityTitle}
                state={state}
                loadingEvents={Math.min(Math.max(activity.length, 3), 5)}
              />
              {activityHref && !loading && (
                <Text as="p">
                  <Link href={activityHref}>{copy.viewAll}</Link>
                </Text>
              )}
            </Card>
          </aside>
        </div>
      </div>
    </Container>
  );
}
