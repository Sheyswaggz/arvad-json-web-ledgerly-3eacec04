"use client";
import { useId, type ReactNode } from "react";
import {
  Accordion,
  AccordionItem,
} from "../../components/accordion/Accordion.js";
import { accordionAttributes, accordionSlots } from "../../components/accordion/variants.js";
import { Badge } from "../../components/badge/Badge.js";
import type { BadgeTone } from "../../components/badge/variants.js";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "../../components/breadcrumbs/Breadcrumbs.js";
import { Button } from "../../components/button/Button.js";
import {
  buttonOptions,
  type ButtonEmphasis,
} from "../../components/button/variants.js";
import { Card } from "../../components/card/Card.js";
import { Container } from "../../components/container/Container.js";
import { Divider } from "../../components/divider/Divider.js";
import { Property, PropertyList } from "../../components/property-list/PropertyList.js";
import { Heading } from "../../components/heading/Heading.js";
import { Image } from "../../components/image/Image.js";
import { Skeleton, useLoadingDelay } from "../../components/skeleton/Skeleton.js";
import { Tab, TabList, TabPanel, Tabs } from "../../components/tabs/Tabs.js";
import { Text } from "../../components/text/Text.js";
import { StarIcon } from "../../icons/index.js";
import { cx } from "../../lib/cx.js";
import { detailAttributes, detailCopy, detailSlots } from "./variants.js";

const SECONDARY = ((["tonal", "outlined"] as const).find((e) =>
  (buttonOptions.emphasis as readonly string[]).includes(e),
) ?? "text") as ButtonEmphasis;

export interface DetailTemplateAction {
  label: string;
  onPress?: () => void;
  icon?: ReactNode;
}

export interface DetailTemplateSection {
  id: string;
  /** The section's h2. Leave it out for content no heading names: it renders without one, so a heading never sits over content it does not head. */
  title?: string;
  content: ReactNode;
}

export interface DetailTemplateSyllabus {
  title: string;
  /** One entry per module or chapter; the first is open. */
  items: { id: string; title: string; content: ReactNode }[];
}

export interface DetailTemplatePanel {
  /** The price as shown: "$49 / month", "Free". */
  price?: string;
  /** A line under the price: "7-day free trial". */
  priceNote?: string;
  /** The page's main action. Leave it out where the record has none (a closed record): never repeat the breadcrumb. */
  primary?: DetailTemplateAction;
  secondary?: DetailTemplateAction;
  /**
   * The record's properties, one compact line each (a PropertyList): Level, Duration; or Status, Assignee. A
   * value is text, a link, a PropertySelect or PropertyTags, so editable properties live here, not in a section.
   */
  facts?: { label: string; value: ReactNode }[];
}

export interface DetailTemplateProps {
  breadcrumbs: BreadcrumbItem[];
  /** A line above the title: the provider, the category. */
  eyebrow?: string;
  title: string;
  summary?: ReactNode;
  /** Out of 5, as shown: "4.8". */
  rating?: string;
  reviewCount?: number;
  badges?: { label: string; tone?: BadgeTone }[];
  image?: { src: string; alt: string };
  sections: DetailTemplateSection[];
  /** stacked: each section under its h2; tabs: one tab per section. */
  sectionsAs?: "stacked" | "tabs";
  syllabus?: DetailTemplateSyllabus;
  panel: DetailTemplatePanel;
  /** The page passes DetailActionBar to the app shell's actionBar with actionBarHideFrom="expanded": the panel's action hides below the expanded breakpoint and the bar from it up. */
  actionBar?: boolean;
  /** loading keeps the breadcrumbs, the section headings and the panel's actions (disabled) and shows skeletons for the record's text, media and facts. */
  state?: "ready" | "loading";
  /**
   * While loading with no title yet: whether the coming title is long (over LONG_TITLE characters), when the
   * app knows (from a list row or a cached record), so the placeholder holds its room. Better, pass the title
   * itself whenever it is known: it shows while the rest loads and nothing moves when the record lands. Without
   * either (a cold load) the placeholder holds one headline line, a short title's room.
   */
  loadingTitleLength?: "short" | "long";
  labels?: Partial<Record<keyof typeof detailCopy, string>>;
  className?: string;
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

/**
 * A title longer than this many characters takes title.lg below the expanded breakpoint instead of
 * headline.lg, so a long title takes fewer lines on phones and tablets.
 */
export const LONG_TITLE = 60;

/** One item in depth: breadcrumbs, title and rating, media, body sections and a side panel with the main action. */
export function DetailTemplate({
  breadcrumbs,
  eyebrow,
  title,
  summary,
  rating,
  reviewCount,
  badges = [],
  image,
  sections,
  sectionsAs = "stacked",
  syllabus,
  panel,
  actionBar = false,
  state = "ready",
  loadingTitleLength,
  labels,
  className,
}: DetailTemplateProps) {
  const copy = { ...detailCopy, ...labels };
  const loading = state === "loading";
  const placeholderShown = useLoadingDelay(loading);
  const id = useId();
  const trail = breadcrumbs.map((b, i) => (i === breadcrumbs.length - 1 && !b.label ? { ...b, label: copy.loading } : b));
  const hasActions = panel.primary !== undefined || panel.secondary !== undefined;
  const hasFacts = (panel.facts?.length ?? 0) > 0;
  const hasPanel = hasActions || hasFacts || panel.price !== undefined;
  const titled = sections.filter((s) => s.title !== undefined);
  const untitled = sections.filter((s) => s.title === undefined);
  const { className: root, ...data } = detailAttributes({
    bar: actionBar ? "shown" : "none",
    titleLength: title.length > LONG_TITLE ? "long" : "regular",
  });

  // A titled section is a region under its h2; an untitled one is plain content that no heading names.
  const block = (s: DetailTemplateSection, content: ReactNode) =>
    s.title === undefined ? (
      <div key={s.id} className={detailSlots.section}>
        {content}
      </div>
    ) : (
      <section key={s.id} className={detailSlots.section} aria-labelledby={`${id}-${s.id}`}>
        <Heading level={2} role="headline.sm" id={`${id}-${s.id}`} className={detailSlots.heading}>
          {s.title}
        </Heading>
        {content}
      </section>
    );

  const { className: accordionRoot, ...accordionData } = accordionAttributes({});
  const syllabusBlock = syllabus && (
    <section className={detailSlots.section} aria-labelledby={`${id}-syllabus`}>
      <Heading
        level={2}
        role="headline.sm"
        id={`${id}-syllabus`}
        className={detailSlots.heading}
      >
        {syllabus.title}
      </Heading>
      {loading ? (
        <div {...accordionData} className={accordionRoot}>
          {Array.from({ length: Math.max(syllabus.items.length, 3) }, (_, i) => (
            <div key={i} className={accordionSlots.item}>
              <div className={accordionSlots.trigger}>
                <Skeleton role="title.sm" lines={1} width={i % 2 ? "half" : "long"} />
              </div>
            </div>
          ))}
        </div>
      ) : (
      <Accordion
        headingLevel={3}
        defaultExpandedKeys={syllabus.items[0] ? [syllabus.items[0].id] : []}
      >
        {syllabus.items.map((m) => (
          <AccordionItem key={m.id} id={m.id} title={m.title}>
            {m.content}
          </AccordionItem>
        ))}
      </Accordion>
      )}
    </section>
  );

  return (
    <Container width="app" spacing="section" className={className}>
      <div {...data} className={cx(root)} aria-busy={loading || undefined}>
        {loading && title && <span className="ds-visually-hidden">{copy.loading}</span>}
        {/* The h1 right below names the page, so the trail's current item is read, not drawn; while the record
            loads with no title yet, that item is named by the wait. */}
        <Breadcrumbs items={trail} current="hidden" />
        <div className={detailSlots.header}>
          {loading ? (
            <>
              {eyebrow !== undefined && <Skeleton role="overline" lines={1} width="half" />}
              {title ? (
                <Heading level={1} role="headline.lg" className={detailSlots.heading}>
                  {title}
                </Heading>
              ) : (
                <>
                  {/* The page keeps its one h1, named by the wait; the title's room is a decorative sibling. */}
                  <Heading level={1} role="headline.lg" className={cx(detailSlots.heading, "ds-visually-hidden")}>
                    {copy.loading}
                  </Heading>
                  {loadingTitleLength ? (
                    <div className={loadingTitleLength === "long" ? detailSlots.titleCompact : detailSlots.titleShort} aria-hidden="true">
                      <span className={placeholderShown ? detailSlots.titleReserve : detailSlots.titleReserveWaiting}>
                        {loadingTitleLength === "long" ? detailCopy.titlePlaceholder : detailCopy.titlePlaceholderShort}
                      </span>
                    </div>
                  ) : (
                    <div className={detailSlots.titleCold} aria-hidden="true">
                      <Skeleton role="headline.lg" lines={1} width="long" />
                    </div>
                  )}
                </>
              )}
              {summary !== undefined && <Skeleton role="body.lg" lines={2} />}
              {(rating !== undefined || badges.length > 0) && <Skeleton role="label.lg" lines={1} width="short" />}
            </>
          ) : (
          <>
          {eyebrow && (
            <Text role="overline" tone="secondary">
              {eyebrow}
            </Text>
          )}
          <Heading level={1} role="headline.lg" className={detailSlots.heading}>
            {title}
          </Heading>
          {summary && (
            <Text as="p" role="body.lg" tone="secondary">
              {summary}
            </Text>
          )}
          {(rating || badges.length > 0) && (
            <div className={detailSlots.meta}>
              {rating && (
                <Text role="label.lg">
                  <StarIcon /> <span aria-hidden="true">{rating}</span>
                  <span className="ds-visually-hidden">
                    {fill(copy.rating, { rating })}
                  </span>
                </Text>
              )}
              {reviewCount !== undefined && (
                <Text role="label.md" tone="secondary">
                  {fill(copy.reviews, { count: reviewCount.toLocaleString() })}
                </Text>
              )}
              {badges.map((b) => (
                <Badge
                  key={b.label}
                  kind="label"
                  emphasis="tonal"
                  tone={b.tone ?? "neutral"}
                >
                  {b.label}
                </Badge>
              ))}
            </div>
          )}
          </>
          )}
        </div>

        <div className={detailSlots.layout}>
          {hasPanel && (
          <aside className={detailSlots.aside} aria-label={title || (loading ? copy.loading : undefined)}>
            <Card>
              <div className={detailSlots.panel}>
                {panel.price !== undefined &&
                  (loading ? (
                    <div>
                      <Skeleton role="headline.sm" lines={1} width="half" />
                      {panel.priceNote !== undefined && <Skeleton role="body.sm" lines={1} width="long" />}
                    </div>
                  ) : (
                  <div>
                    <Text as="p" role="headline.sm">
                      {panel.price}
                    </Text>
                    {panel.priceNote && (
                      <Text as="p" role="body.sm" tone="secondary">
                        {panel.priceNote}
                      </Text>
                    )}
                  </div>
                  ))}
                {hasActions && (
                <div className={detailSlots.cta}>
                  {panel.primary && (
                    <Button
                      emphasis="filled"
                      size="lg"
                      leadingIcon={panel.primary.icon}
                      onPress={panel.primary.onPress}
                      isDisabled={loading}
                    >
                      {panel.primary.label}
                    </Button>
                  )}
                  {panel.secondary && (
                    <Button
                      emphasis={SECONDARY}
                      leadingIcon={panel.secondary.icon}
                      onPress={panel.secondary.onPress}
                      isDisabled={loading}
                    >
                      {panel.secondary.label}
                    </Button>
                  )}
                </div>
                )}
                {hasFacts && (
                  <>
                    {(hasActions || panel.price !== undefined) && <Divider decorative />}
                    <PropertyList aria-label={copy.keyFacts}>
                      {panel.facts!.map((f) => (
                        <Property key={f.label} label={f.label}>
                          {loading ? <Skeleton role="body.sm" lines={1} width="long" /> : f.value}
                        </Property>
                      ))}
                    </PropertyList>
                  </>
                )}
              </div>
            </Card>
          </aside>
          )}

          <div className={detailSlots.main}>
            {image && loading && <Skeleton shape="block" />}
            {image && !loading && (
              <Image
                src={image.src}
                alt={image.alt}
                ratio="wide"
                loading="eager"
              />
            )}
            {loading ? (
              sections.map((s) => block(s, <Skeleton lines={3} />))
            ) : sectionsAs === "tabs" ? (
              <>
                {untitled.map((s) => block(s, s.content))}
                <Tabs defaultSelectedKey={titled[0]?.id}>
                  <TabList aria-label={title}>
                    {titled.map((s) => (
                      <Tab key={s.id} id={s.id}>
                        {s.title}
                      </Tab>
                    ))}
                  </TabList>
                  {titled.map((s) => (
                    <TabPanel key={s.id} id={s.id}>
                      <Heading level={2} className="ds-visually-hidden">
                        {s.title}
                      </Heading>
                      {s.content}
                    </TabPanel>
                  ))}
                </Tabs>
              </>
            ) : (
              sections.map((s) => block(s, s.content))
            )}
            {syllabusBlock}
          </div>
        </div>
      </div>
    </Container>
  );
}

export interface DetailActionBarProps {
  price?: string;
  priceNote?: string;
  primary?: DetailTemplateAction;
  secondary?: DetailTemplateAction;
  /** loading shows the price as a skeleton and disables the actions. */
  state?: "ready" | "loading";
  className?: string;
}

/** The detail page's sticky action bar content: price and the main action. Pass it to the app shell's actionBar. */
export function DetailActionBar({
  price,
  priceNote,
  primary,
  secondary,
  state = "ready",
  className,
}: DetailActionBarProps) {
  const { className: root, ...data } = detailAttributes({});
  const loading = state === "loading";
  return (
    <div {...data} className={cx(root, className)}>
      <div className={detailSlots.bar}>
        {price !== undefined && loading && (
          <div className={detailSlots.summary}>
            <Skeleton role="title.md" lines={1} />
            {priceNote !== undefined && <Skeleton role="body.sm" lines={1} />}
          </div>
        )}
        {price && !loading && (
          <div className={detailSlots.summary}>
            <Text role="title.md">{price}</Text>
            {priceNote && (
              <Text role="body.sm" tone="secondary">
                {priceNote}
              </Text>
            )}
          </div>
        )}
        <div className={detailSlots.meta}>
          {secondary && (
            <Button emphasis={SECONDARY} onPress={secondary.onPress} isDisabled={loading}>
              {secondary.label}
            </Button>
          )}
          {primary && (
            <Button emphasis="filled" onPress={primary.onPress} isDisabled={loading}>
              {primary.label}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
