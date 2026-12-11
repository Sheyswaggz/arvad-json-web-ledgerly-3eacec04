import { appShellSlots, Container, NavLink, Text } from "@app/ds";
import { t } from "./i18n";
import type { ownerInView, Width } from "./nav-sections";

/** The design system's visibility wrapper for a set of widths; undefined for none, null for every width. */
function visibility(at: readonly Width[]): string | null | undefined {
  const c = at.includes("compact");
  const m = at.includes("medium");
  const e = at.includes("expanded");
  if (c && m && e) return null;
  if (!c && !m && !e) return undefined;
  if (c && m) return appShellSlots.showUpToMedium;
  if (m && e) return appShellSlots.showMediumUp;
  if (c && e) return appShellSlots.showCompactExpanded;
  return c ? appShellSlots.showCompact : m ? appShellSlots.showMedium : appShellSlots.showExpanded;
}

/**
 * The pages of the owner in view as a row of links above the page, at the widths `at` whose navigation container
 * draws the owner as one entry (the top bar, the bottom bar), so every page stays one step away there.
 */
export function OwnerPages({
  owner,
  at,
}: {
  owner: NonNullable<ReturnType<typeof ownerInView>>;
  at: readonly Width[];
}) {
  const shown = visibility(at);
  if (shown === undefined) return null;
  const row = (
    <Container width="app">
      <nav
        aria-label={t("shell.nav.ownerPages", { owner: owner.label })}
        className="shell-owner-pages"
      >
        <ul>
          {owner.children.map((c) => (
            <li key={c.id}>
              <NavLink
                href={c.href}
                isCurrent={c.id === owner.current}
                trailing={
                  c.count ? (
                    <Text role="caption" tone="secondary">
                      {c.count.value}
                    </Text>
                  ) : undefined
                }
              >
                {c.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </Container>
  );
  return shown === null ? row : <div className={shown}>{row}</div>;
}
