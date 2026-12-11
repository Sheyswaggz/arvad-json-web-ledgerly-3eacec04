import { Skeleton } from "@app/ds";
import { glyphInitial, glyphTone } from "./glyph";
import { AppIcon, hasIcon } from "./icon";
import "./GlyphTile.css";

/**
 * A square tile on a categorical tint with a glyph: the icon, or the name's first letter when there is none, so a
 * record or module without a picture still has a mark (research/ui-quality.md §6). Decorative: its name is beside it.
 */
export function GlyphTile({
  seed,
  icon,
  name = "",
  size = "md",
  state = "ready",
}: {
  /** Chooses the tint: a record's or a module's id. */
  seed: string;
  /** A semantic icon id (`list`); the initial of `name` shows when the design system has no such icon. */
  icon?: string;
  /** The name the tile stands beside, for the initial. */
  name?: string;
  size?: "sm" | "md" | "lg";
  /** loading: the tile's place, at its size, while the record loads. */
  state?: "ready" | "loading";
}) {
  if (state === "loading")
    return (
      <span className="shell-glyph-tile" data-size={size} data-state="loading" aria-hidden="true">
        <Skeleton shape="fill" />
      </span>
    );
  return (
    <span
      className="shell-glyph-tile"
      data-size={size}
      data-tone={glyphTone(seed)}
      aria-hidden="true"
    >
      {icon && hasIcon(icon) ? (
        <AppIcon id={icon} size={size} />
      ) : (
        <span className="shell-glyph-initial">{glyphInitial(name)}</span>
      )}
    </span>
  );
}
