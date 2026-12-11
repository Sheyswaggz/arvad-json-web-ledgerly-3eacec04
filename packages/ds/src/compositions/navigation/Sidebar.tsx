import type { ReactNode } from "react";
import { cx } from "../../lib/cx.js";
import { NavGroups } from "./groups.js";
import { LinkPlaces, LoadingLabel, type PendingNavigation } from "./places.js";
import { Logo, sectionsOf, ui, type LogoForm, type NavigationContext } from "./shared.js";
import { navigationAttributes, navigationCopy, navigationSlots as slots } from "./variants.js";

/** The app-supplied destinations every navigation container takes (`sections`). */
export type { NavChild, NavItem, NavSection } from "./shared.js";
export { MAX_NAV_CHILDREN } from "./shared.js";

export interface SidebarProps extends NavigationContext, PendingNavigation {
  /** The brand block's logo form; default from the footer's brand block. */
  logo?: LogoForm;
  /** The sunken surface (default) or the page surface. */
  surface?: "sunken" | "default";
  /** Content between the brand block and the destinations (a workspace switcher). */
  top?: ReactNode;
  /** Secondary content under the destinations (wide screens). */
  children?: ReactNode;
  homeHref?: string;
  /** The nav landmark's name. */
  label?: string;
  /** While loading with no `top` yet: a workspace switcher will show, so its place is held. */
  loadingSwitcher?: boolean;
  className?: string;
}

/** A permanent side column with the brand block and every destination, for wide screens. */
export function Sidebar({
  logo = ui.footer.site.brandBlock.logo,
  surface = "sunken",
  top,
  children,
  homeHref,
  currentPath,
  hrefFor,
  sections,
  label = navigationCopy.label,
  state = "ready",
  loadingItems = ui.navigation.destinations.length,
  loadingSwitcher = false,
  className,
}: SidebarProps) {
  const { className: root, ...data } = navigationAttributes({ container: "sidebar" });
  const loading = state === "loading";
  return (
    <nav aria-label={label} aria-busy={loading || undefined} {...data} data-surface={surface === "sunken" ? "sunken" : undefined} className={cx(root, className)}>
      <div className={slots.inner}>
        <div className={slots.brand}>
          <Logo form={logo} href={homeHref} classes={slots} />
        </div>
        {top}
        {loading ? (
          <>
            <LoadingLabel text={navigationCopy.loading} />
            <LinkPlaces count={loadingItems} switcher={loadingSwitcher && !top} />
          </>
        ) : (
          <NavGroups sections={sectionsOf({ sections, hrefFor })} currentPath={currentPath} />
        )}
        {children}
      </div>
    </nav>
  );
}
