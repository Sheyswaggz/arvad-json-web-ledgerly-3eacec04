// The one SVG allowlist (`research/assets.md` §4.5): the upload route's sanitiser (image-meta.ts) and the
// compiler's (engine/src/compiler/assets/svg.ts) both rebuild a document from these elements, attributes and
// references and refuse everything else by name. No imports, so the compiler reads this file as it ships.

/** Elements a sanitised SVG may hold. */
export const SVG_ELEMENTS: ReadonlySet<string> = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "defs",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
  "mask",
  "title",
  "desc",
  "use",
]);

/** The only elements that hold text. */
export const SVG_TEXT_ELEMENTS: ReadonlySet<string> = new Set(["title", "desc"]);

/** Attributes a sanitised SVG may hold, besides the namespaces on the root and a local `href` on `use`. */
export const SVG_ATTRIBUTES: ReadonlySet<string> = new Set([
  "x",
  "y",
  "width",
  "height",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "fr",
  "x1",
  "y1",
  "x2",
  "y2",
  "points",
  "d",
  "viewBox",
  "preserveAspectRatio",
  "version",
  "transform",
  "id",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-opacity",
  "stroke-width",
  "stroke-linejoin",
  "stroke-linecap",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "opacity",
  "clip-rule",
  "clip-path",
  "mask",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "clipPathUnits",
  "maskUnits",
  "maskContentUnits",
]);

export const SVG_NS = "http://www.w3.org/2000/svg";
export const XLINK_NS = "http://www.w3.org/1999/xlink";
/** An `id` a document may declare and a local reference may name. */
export const LOCAL_ID = /^[A-Za-z_][\w.-]*$/;
/** The one `url()` an attribute may hold: a reference to an element of the same document. */
export const LOCAL_URL = /^url\(#[A-Za-z_][\w.-]*\)$/;
/** Deeper nesting is refused, so a document cannot exhaust the parser's stack. */
export const SVG_MAX_DEPTH = 64;

/** Stops the sanitiser with the reason; each caller throws its own error type. */
export type Refuse = (what: string) => never;

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

/** Text with its character references resolved; any reference outside the five XML names and numeric ones is refused. */
export function decodeSvgText(s: string, refuse: Refuse): string {
  return s.replace(/&([^;\s&]*);?/g, (ref, name: string) => {
    if (!ref.endsWith(";")) refuse("svg: an unterminated character reference");
    if (name in NAMED) return NAMED[name]!;
    const code = /^#x[0-9a-fA-F]{1,6}$/.test(name)
      ? parseInt(name.slice(2), 16)
      : /^#[0-9]{1,7}$/.test(name)
        ? parseInt(name.slice(1), 10)
        : -1;
    if (code < 0) refuse(`svg: entity &${name};`);
    if (
      (code < 32 && code !== 9 && code !== 10 && code !== 13) ||
      (code >= 0xd800 && code <= 0xdfff) ||
      code > 0x10ffff
    )
      refuse(`svg: character &${name};`);
    return String.fromCodePoint(code);
  });
}

/**
 * One attribute as kept, with `xlink:href` written as `href`; null for a namespace declaration the root may
 * carry (the sanitisers write their own). Anything outside the allowlist is refused by name.
 */
export function svgAttribute(
  element: string,
  name: string,
  value: string,
  refuse: Refuse,
): [string, string] | null {
  if (name === "xmlns")
    return value === SVG_NS && element === "svg" ? null : refuse(`svg: xmlns="${value}"`);
  if (name === "xmlns:xlink")
    return value === XLINK_NS && element === "svg" ? null : refuse(`svg: xmlns:xlink="${value}"`);
  if (name === "href" || name === "xlink:href") {
    if (element !== "use" || !value.startsWith("#") || !LOCAL_ID.test(value.slice(1)))
      refuse(`svg: <${element}> ${name}="${value}"`);
    return ["href", value];
  }
  if (!SVG_ATTRIBUTES.has(name)) refuse(`svg: attribute ${name} on <${element}>`);
  if (/url\s*\(/i.test(value) && !LOCAL_URL.test(value.trim())) refuse(`svg: ${name}="${value}"`);
  if (name === "id" && !LOCAL_ID.test(value)) refuse(`svg: id="${value}"`);
  return [name, value];
}
