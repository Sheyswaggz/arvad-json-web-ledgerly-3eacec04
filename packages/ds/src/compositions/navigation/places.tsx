import { Skeleton } from "../../components/skeleton/Skeleton.js";
import { cx } from "../../lib/cx.js";
import { navLinkAttributes, navLinkSlots } from "../../components/nav-link/variants.js";
import { navigationSlots as slots } from "./variants.js";

// What a navigation container draws while its destinations load: one place per destination on the
// container's own slot classes, so the loaded entries take exactly the room their places held. Places are
// decorative; the container's nav carries aria-busy and names the wait once.

export interface PendingNavigation {
  /** loading: the container draws places instead of the destinations. Default ready. */
  state?: "ready" | "loading";
  /** How many places a loading container draws. Default the definition's destination count. */
  loadingItems?: number;
}

/** A rail or bottom-bar entry's place: icon above a label line. */
export function ItemPlaces({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={slots.entry} aria-hidden="true">
          <span className={slots.item}>
            <span className={slots.itemIcon}>
              <span className={slots.placeIcon}>
                <Skeleton shape="fill" />
              </span>
            </span>
            <span className={slots.placeLabel}>
              <Skeleton lines={1} role="label.md" width={i % 2 ? "half" : "long"} />
            </span>
          </span>
        </li>
      ))}
    </>
  );
}

/** A sidebar's places: the switcher's when one will show, then one link row per destination. */
export function LinkPlaces({ count, switcher }: { count: number; switcher: boolean }) {
  const { className: root, ...data } = navLinkAttributes({});
  return (
    <div aria-hidden="true">
      {switcher && (
        <span className={slots.workspacePlace}>
          <span className={slots.placeIcon}>
            <Skeleton shape="fill" />
          </span>
          <span className={slots.placeLabel}>
            <Skeleton lines={2} role="label.sm" width="long" />
          </span>
        </span>
      )}
      <ul className={slots.links}>
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <span {...data} className={cx(root, slots.link)}>
              <span className={navLinkSlots.icon}>
                <span className={slots.placeIcon}>
                  <Skeleton shape="fill" />
                </span>
              </span>
              <span className={slots.placeLabel}>
                <Skeleton lines={1} role="label.lg" width={i % 3 === 1 ? "half" : "long"} />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The wait's one announcement for a loading container. */
export function LoadingLabel({ text }: { text: string }) {
  return <span className="ds-visually-hidden">{text}</span>;
}
