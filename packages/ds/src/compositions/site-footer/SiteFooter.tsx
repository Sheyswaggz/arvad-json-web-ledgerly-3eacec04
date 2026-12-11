import type { ReactNode } from "react";
import { Link as AriaLink, VisuallyHidden } from "react-aria-components";
import { Accordion, AccordionItem } from "../../components/accordion/Accordion.js";
import { PlayIcon, SmartphoneIcon } from "../../icons/index.js";
import { SocialMark, socialLabel } from "../../icons/social.js";
import { cx } from "../../lib/cx.js";
import { Logo, destinationOf, hrefOf, ui, type FooterConfig, type ItemOf, type SlotItem } from "../navigation/shared.js";
import type { DestinationId } from "../config.js";
import { AppearanceSwitcher, LocaleSwitcher, type Locale } from "../navigation/switchers.js";
import { Newsletter } from "./newsletter.js";
import {
  siteFooterAttributes,
  siteFooterCopy as copy,
  siteFooterSlots as slots,
  type SiteFooterSurface,
  type SiteFooterVariant,
} from "./variants.js";

export interface SiteFooterProps {
  /** Override the definition's variant (documentation, templates). */
  variant?: SiteFooterVariant;
  surface?: SiteFooterSurface;
  /** Override the definition's columns and extras (documentation). */
  site?: Partial<FooterConfig["site"]>;
  locales?: Locale[];
  /** Called with the email address when someone subscribes. */
  onSubscribe?: (email: string) => void;
  homeHref?: string;
  className?: string;
}

// Social items name a network; these are the networks' home pages.
const STORES = {
  "app-store": { href: "https://apps.apple.com", small: copy.appStoreSmall, name: copy.appStore, Icon: SmartphoneIcon },
  "google-play": { href: "https://play.google.com", small: copy.googlePlaySmall, name: copy.googlePlay, Icon: PlayIcon },
} as const;

/** A link id renders that external link; a destination id renders the page it names. */
function FooterLink({ id, className = slots.link, hrefFor }: { id: string; className?: string; hrefFor?: (destination: DestinationId) => string }) {
  const destination = destinationOf(id);
  if (destination)
    return (
      <AriaLink href={hrefOf(id, hrefFor)} className={className}>
        {destination.label}
      </AriaLink>
    );
  const link = ui.links[id];
  if (!link) return null;
  return (
    <AriaLink href={link.url} className={className}>
      {link.label}
    </AriaLink>
  );
}

function LinkList({ links }: { links: readonly string[] }) {
  return (
    <ul className={slots.columnList}>
      {links.map((id) => (
        <li key={id}>
          <FooterLink id={id} />
        </li>
      ))}
    </ul>
  );
}

function Social({ item }: { item: ItemOf<"social"> }) {
  return (
    <ul className={slots.socialList} aria-label={copy.social}>
      {item.networks.map(({ network, link }) => (
        <li key={network}>
          <AriaLink href={ui.links[link]?.url} className={slots.socialLink}>
            <SocialMark network={network} />
            <VisuallyHidden>{socialLabel(network)}</VisuallyHidden>
          </AriaLink>
        </li>
      ))}
    </ul>
  );
}

function StoreBadges({ item }: { item: ItemOf<"storeBadges"> }) {
  return (
    <ul className={slots.storeList} aria-label={copy.apps}>
      {item.stores.map((id) => {
        const store = STORES[id];
        return (
          <li key={id}>
            <AriaLink href={store.href} className={slots.store}>
              <span className={slots.storeIcon} aria-hidden="true">
                <store.Icon />
              </span>
              <span className={slots.storeText}>
                <span className={slots.storeSmall}>{store.small}</span>
                <span className={slots.storeName}>{store.name}</span>
              </span>
            </AriaLink>
          </li>
        );
      })}
    </ul>
  );
}

function Extra({ item, locales, onSubscribe }: { item: SlotItem; locales?: Locale[]; onSubscribe?: (email: string) => void }): ReactNode {
  switch (item.kind) {
    case "social":
      return <Social item={item} />;
    case "storeBadges":
      return <StoreBadges item={item} />;
    case "newsletter":
      return <Newsletter item={item} onSubscribe={onSubscribe} />;
    case "localeSwitcher":
      return <LocaleSwitcher locales={locales} />;
    case "appearanceSwitcher":
      return <AppearanceSwitcher />;
    default:
      return null;
  }
}

function Columns({ columns, compact }: { columns: readonly ItemOf<"linkGroup">[]; compact: "accordion" | "stacked" }) {
  if (!columns.length) return null;
  const grid = (
    <div className={slots.columns}>
      {columns.map((c) => (
        <section key={c.title} className={slots.column}>
          <h2 className={slots.columnTitle}>{c.title}</h2>
          <LinkList links={c.links} />
        </section>
      ))}
    </div>
  );
  if (compact === "stacked") return grid;
  return (
    <>
      <div className={slots.showMediumUp}>{grid}</div>
      <div className={slots.showCompact}>
        <div className={slots.columns}>
        <Accordion headingLevel={2} allowsMultipleExpanded>
          {columns.map((c) => (
            <AccordionItem key={c.title} title={c.title}>
              <LinkList links={c.links} />
            </AccordionItem>
          ))}
        </Accordion>
        </div>
      </div>
    </>
  );
}

/** The site footer from the definition: brand block, columns, extras and the legal line, in a contentinfo landmark. */
export function SiteFooter({ variant, surface, site: override, locales, onSubscribe, homeHref, className }: SiteFooterProps) {
  const site = { ...ui.footer.site, ...override };
  const v: SiteFooterVariant = variant ?? site.variant;
  const sf: SiteFooterSurface = surface ?? site.surface;
  const { className: root, ...data } = siteFooterAttributes({ variant: v, surface: sf });
  const isSwitcher = (i: SlotItem) => i.kind === "localeSwitcher" || i.kind === "appearanceSwitcher";
  const switchers = site.extras.filter(isSwitcher);
  const extras = site.extras.filter((i) => !isSwitcher(i));
  const leadKinds = v === "mega" ? new Set(["newsletter", "storeBadges"]) : new Set<string>();
  const leadItems = extras.filter((i) => leadKinds.has(i.kind));
  const bodyExtras = extras.filter((i) => !leadKinds.has(i.kind));
  const extra = (items: readonly SlotItem[]) => items.map((item, i) => <Extra key={`${item.kind}-${i}`} item={item} locales={locales} onSubscribe={onSubscribe} />);

  const logo = <Logo form={site.brandBlock.logo} href={homeHref} classes={slots} />;
  const legal = (
    <div className={slots.legal}>
      <p className={slots.legalText}>{ui.copy.copyright}</p>
      {site.legal.links.length > 0 && (
        <ul className={slots.legalLinks} aria-label={copy.legal}>
          {site.legal.links.map((id) => (
            <li key={id}>
              <FooterLink id={id} className={slots.legalLink} />
            </li>
          ))}
        </ul>
      )}
      {switchers.length > 0 && <div className={slots.legalEnd}>{extra(switchers)}</div>}
    </div>
  );

  let body: ReactNode = null;
  if (v === "centered")
    body = (
      <>
        <div className={slots.brand}>
          {logo}
          {site.brandBlock.tagline && <p className={slots.tagline}>{site.brandBlock.tagline}</p>}
        </div>
        <ul className={slots.row}>
          {site.columns.flatMap((c) => c.links).map((id) => (
            <li key={id}>
              <FooterLink id={id} />
            </li>
          ))}
        </ul>
        {bodyExtras.length > 0 && <div className={slots.extras}>{extra(bodyExtras)}</div>}
      </>
    );
  else if (v !== "minimal")
    body = (
      <>
        {leadItems.length > 0 && <div className={slots.lead}>{extra(leadItems)}</div>}
        <div className={slots.top}>
          <div className={slots.brand}>
            {logo}
            {site.brandBlock.tagline && <p className={slots.tagline}>{site.brandBlock.tagline}</p>}
            {bodyExtras.length > 0 && <div className={slots.extras}>{extra(bodyExtras)}</div>}
          </div>
          <Columns columns={site.columns} compact={site.compact} />
        </div>
      </>
    );

  return (
    <footer {...data} data-surface={sf === "base" ? undefined : sf} className={cx(root, className)}>
      <div className={slots.inner}>
        {body}
        {legal}
      </div>
    </footer>
  );
}

