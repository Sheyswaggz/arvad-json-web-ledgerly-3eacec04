// Uploaded images are stored without the metadata a camera or editor writes (EXIF with location, camera and
// timestamps, XMP, IPTC, comments, text chunks) and without re-encoding: each container is parsed, its
// metadata segments dropped, and the rest copied byte for byte. The colour profile stays, and the EXIF
// orientation stays as a minimal EXIF holding only that tag, since no format here can rotate its pixels without
// decoding them. A file that does not parse to its end is refused whole.

import {
  decodeSvgText,
  SVG_ELEMENTS,
  SVG_MAX_DEPTH,
  SVG_NS,
  svgAttribute as allowedAttribute,
} from "./svg-allowlist";

/** Why an image was refused: cut short, not a valid file of its type, or an SVG outside the allowlist. */
export type ImageFault = "truncated" | "malformed" | "svg-refused";

/** An image the upload route refuses; `fault` is the reason the route answers with. */
export class ImageInvalid extends Error {
  readonly fault: ImageFault;
  constructor(fault: ImageFault, detail: string) {
    super(`${fault}: ${detail}`);
    this.fault = fault;
  }
}

/** An image ready to store. */
export interface CleanImage {
  /** The bytes to store: the upload without its metadata, the encoded pixels untouched. */
  bytes: Uint8Array;
  /** Width as displayed, after the kept orientation; null for an SVG that gives no size. */
  width: number | null;
  /** Height as displayed, after the kept orientation; null for an SVG that gives no size. */
  height: number | null;
}

/** The types `cleanImage` takes. */
export const IMAGE_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
];

/** The upload's bytes with metadata removed, and its displayed size; throws `ImageInvalid` for any file that does not parse. */
export function cleanImage(type: string, bytes: Uint8Array): CleanImage {
  switch (type) {
    case "image/jpeg":
      return cleanJpeg(bytes);
    case "image/png":
      return cleanPng(bytes);
    case "image/webp":
      return cleanWebp(bytes);
    case "image/gif":
      return cleanGif(bytes);
    case "image/svg+xml":
      return cleanSvg(bytes);
  }
  throw new ImageInvalid("malformed", `not an image type: ${type}`);
}

// ---------------------------------------------------------------- bytes

function truncated(what: string): never {
  throw new ImageInvalid("truncated", what);
}
function malformed(what: string): never {
  throw new ImageInvalid("malformed", what);
}
const need = (b: Uint8Array, end: number, what: string) => {
  if (end > b.length) truncated(what);
};
const be16 = (b: Uint8Array, i: number) => (b[i]! << 8) | b[i + 1]!;
const be32 = (b: Uint8Array, i: number) =>
  ((b[i]! << 24) | (b[i + 1]! << 16) | (b[i + 2]! << 8) | b[i + 3]!) >>> 0;
const le16 = (b: Uint8Array, i: number) => b[i]! | (b[i + 1]! << 8);
const le24 = (b: Uint8Array, i: number) => b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16);
const le32 = (b: Uint8Array, i: number) =>
  (b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16) | (b[i + 3]! << 24)) >>> 0;
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
const startsWith = (b: Uint8Array, text: string) =>
  b.length >= text.length && ascii(b, 0, text.length) === text;

function join(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Orientations 5 to 8 turn the picture a quarter, so it displays with width and height swapped. */
const displayed = (width: number, height: number, orientation: number) =>
  orientation >= 5 ? { width: height, height: width } : { width, height };

// ---------------------------------------------------------------- EXIF

/** The EXIF orientation (1 to 8) in a TIFF block, or 1 when the block has none or cannot be read. */
export function exifOrientation(tiff: Uint8Array): number {
  if (tiff.length < 8) return 1;
  const little = tiff[0] === 0x49 && tiff[1] === 0x49;
  if (!little && !(tiff[0] === 0x4d && tiff[1] === 0x4d)) return 1;
  const u16 = (i: number) => (little ? le16(tiff, i) : be16(tiff, i));
  const u32 = (i: number) => (little ? le32(tiff, i) : be32(tiff, i));
  if (u16(2) !== 42) return 1;
  const ifd = u32(4);
  if (ifd < 8 || ifd + 2 > tiff.length) return 1;
  const count = u16(ifd);
  for (let k = 0; k < count; k++) {
    const entry = ifd + 2 + k * 12;
    if (entry + 12 > tiff.length) return 1;
    if (u16(entry) !== 0x0112) continue;
    const value = u16(entry + 8);
    return u16(entry + 2) === 3 && u32(entry + 4) === 1 && value >= 1 && value <= 8 ? value : 1;
  }
  return 1;
}

/** A big-endian TIFF block whose only tag is the orientation. */
export const orientationTiff = (orientation: number) =>
  Uint8Array.from([
    0x4d,
    0x4d,
    0,
    42,
    0,
    0,
    0,
    8,
    0,
    1,
    0x01,
    0x12,
    0,
    3,
    0,
    0,
    0,
    1,
    0,
    orientation,
    0,
    0,
    0,
    0,
    0,
    0,
  ]);

// ---------------------------------------------------------------- JPEG

const isFrameMarker = (m: number) =>
  m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;
// Quantisation and Huffman tables, arithmetic conditioning, restart interval, line count, hierarchical
// progression and expansion: the segments a decoder needs besides the frame and scans.
const TABLE_MARKERS = new Set([0xdb, 0xc4, 0xcc, 0xdd, 0xdc, 0xde, 0xdf]);

/**
 * Keeps SOI, the frame, tables and scans, EOI, the ICC_PROFILE APP2 segments, the Adobe APP14 segment (it says
 * how the decoder converts colour) and a JFIF APP0 without its thumbnail; an EXIF APP1 becomes a minimal EXIF
 * with the orientation, or goes when the orientation is the default. Every other APPn, COM, and any bytes after
 * EOI (where a Multi-Picture file keeps further images with their own EXIF) are dropped.
 */
function cleanJpeg(b: Uint8Array): CleanImage {
  need(b, 2, "jpeg: start of image");
  if (b[0] !== 0xff || b[1] !== 0xd8) malformed("jpeg: no start of image");
  const out: Uint8Array[] = [b.subarray(0, 2)];
  let frame: { width: number; height: number } | null = null;
  let scans = 0;
  let orientation = 1;
  let exifAt = -1;
  let i = 2;
  for (;;) {
    need(b, i + 2, "jpeg: marker");
    if (b[i] !== 0xff) malformed(`jpeg: no marker at ${i}`);
    while (b[i + 1] === 0xff) {
      i++;
      need(b, i + 2, "jpeg: marker");
    }
    const m = b[i + 1]!;
    if (m === 0xd9) {
      if (!frame || !scans) malformed("jpeg: end of image before a frame and a scan");
      out.push(b.subarray(i, i + 2));
      break;
    }
    if (m === 0x01) {
      out.push(b.subarray(i, i + 2));
      i += 2;
      continue;
    }
    need(b, i + 4, "jpeg: segment length");
    const length = be16(b, i + 2);
    if (length < 2) malformed(`jpeg: segment length ${length}`);
    const end = i + 2 + length;
    need(b, end, "jpeg: segment");
    const segment = b.subarray(i, end);
    const body = b.subarray(i + 4, end);
    if (m === 0xe0) {
      if (startsWith(body, "JFIF\0") && body.length >= 14)
        out.push(
          join([
            Uint8Array.from([0xff, 0xe0, 0, 16]),
            body.subarray(0, 12),
            Uint8Array.from([0, 0]),
          ]),
        );
    } else if (m === 0xe1) {
      if (startsWith(body, "Exif\0\0") && exifAt < 0) {
        orientation = exifOrientation(body.subarray(6));
        exifAt = out.length;
        out.push(new Uint8Array(0));
      }
    } else if (m === 0xe2) {
      if (startsWith(body, "ICC_PROFILE\0")) out.push(segment);
    } else if (m === 0xee) {
      if (startsWith(body, "Adobe")) out.push(segment);
    } else if ((m >= 0xe3 && m <= 0xef) || m === 0xfe) {
      // Other application segments (IPTC, XMP extensions, maker data) and comments.
    } else if (isFrameMarker(m)) {
      if (frame) malformed("jpeg: a second frame");
      if (length < 8 || length !== 8 + 3 * body[5]! || body[5] === 0)
        malformed("jpeg: frame header");
      frame = { height: be16(body, 1), width: be16(body, 3) };
      if (!frame.width || !frame.height) malformed("jpeg: frame without a size");
      out.push(segment);
    } else if (TABLE_MARKERS.has(m)) {
      out.push(segment);
    } else if (m === 0xda) {
      if (!frame) malformed("jpeg: scan before the frame");
      // Entropy-coded data runs to the next marker: 0xFF followed by neither a stuffed 0x00 nor a restart.
      let j = end;
      for (;;) {
        j = b.indexOf(0xff, j);
        if (j < 0 || j + 1 >= b.length) truncated("jpeg: scan data");
        const next = b[j + 1]!;
        if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) j += 2;
        else if (next === 0xff) j += 1;
        else break;
      }
      out.push(b.subarray(i, j));
      scans++;
      i = j;
      continue;
    } else {
      malformed(`jpeg: marker 0x${m.toString(16)}`);
    }
    i = end;
  }
  if (exifAt >= 0 && orientation !== 1)
    out[exifAt] = join([
      Uint8Array.from([0xff, 0xe1, 0, 34]),
      new TextEncoder().encode("Exif\0\0"),
      orientationTiff(orientation),
    ]);
  return {
    bytes: join(out),
    ...displayed(frame.width, frame.height, orientation),
  };
}

// ---------------------------------------------------------------- PNG

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// Critical chunks, transparency, colour space (iCCP, cHRM, gAMA, sRGB, cICP), significant bits and the
// animation chunks of APNG.
const PNG_KEEP = new Set([
  "IHDR",
  "PLTE",
  "IDAT",
  "IEND",
  "tRNS",
  "iCCP",
  "cHRM",
  "gAMA",
  "sRGB",
  "cICP",
  "sBIT",
  "acTL",
  "fcTL",
  "fdAT",
]);

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

/** CRC-32 as PNG chunks carry it. */
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of b) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** One PNG chunk: length, type, data and CRC. */
export function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/**
 * Keeps the chunks in `PNG_KEEP`; an eXIf before the image data becomes a minimal eXIf with the orientation, or
 * goes when the orientation is the default. Text (tEXt, iTXt, zTXt), tIME, other ancillary chunks and bytes
 * after IEND are dropped; an unknown critical chunk or a bad CRC refuses the file.
 */
function cleanPng(b: Uint8Array): CleanImage {
  need(b, 8, "png: signature");
  if (PNG_SIGNATURE.some((v, k) => b[k] !== v)) malformed("png: signature");
  const out: Uint8Array[] = [b.subarray(0, 8)];
  let size: { width: number; height: number } | null = null;
  let data = false;
  let orientation = 1;
  let exifAt = -1;
  let i = 8;
  for (;;) {
    need(b, i + 8, "png: chunk header");
    const length = be32(b, i);
    const type = ascii(b, i + 4, 4);
    if (length > 0x7fffffff) malformed(`png: ${type} length`);
    if (!/^[A-Za-z]{4}$/.test(type)) malformed("png: chunk type");
    const end = i + 12 + length;
    need(b, end, `png: ${type}`);
    if (crc32(b.subarray(i + 4, i + 8 + length)) !== be32(b, i + 8 + length))
      malformed(`png: ${type} CRC`);
    const chunk = b.subarray(i, end);
    const body = b.subarray(i + 8, i + 8 + length);
    if (!size) {
      if (type !== "IHDR" || length !== 13) malformed("png: IHDR is not first");
      size = { width: be32(body, 0), height: be32(body, 4) };
      if (!size.width || !size.height || size.width > 0x7fffffff || size.height > 0x7fffffff)
        malformed("png: size");
    } else if (type === "IHDR") malformed("png: a second IHDR");
    if (type === "IEND") {
      if (!data) malformed("png: no image data");
      out.push(chunk);
      break;
    }
    if (type === "IDAT") data = true;
    if (PNG_KEEP.has(type)) out.push(chunk);
    else if (type === "eXIf") {
      if (!data && exifAt < 0) {
        orientation = exifOrientation(body);
        exifAt = out.length;
        out.push(new Uint8Array(0));
      }
    } else if (type.charCodeAt(0) < 0x61) malformed(`png: unknown critical chunk ${type}`);
    i = end;
  }
  if (exifAt >= 0 && orientation !== 1)
    out[exifAt] = pngChunk("eXIf", orientationTiff(orientation));
  return {
    bytes: join(out),
    ...displayed(size.width, size.height, orientation),
  };
}

// ---------------------------------------------------------------- WebP

// VP8X flags: ICC profile, alpha, EXIF, XMP, animation.
const VP8X_ICC = 0x20;
const VP8X_EXIF = 0x08;
const VP8X_XMP = 0x04;
const VP8X_ANIMATION = 0x02;
const WEBP_KEEP = new Set(["VP8X", "ICCP", "ANIM", "ANMF", "ALPH", "VP8 ", "VP8L"]);

function vp8Size(body: Uint8Array): { width: number; height: number } {
  if (body.length < 10) truncated("webp: VP8 header");
  if (body[0]! & 1 || body[3] !== 0x9d || body[4] !== 0x01 || body[5] !== 0x2a)
    malformed("webp: VP8 key frame");
  return { width: le16(body, 6) & 0x3fff, height: le16(body, 8) & 0x3fff };
}

function vp8lSize(body: Uint8Array): { width: number; height: number } {
  if (body.length < 5) truncated("webp: VP8L header");
  if (body[0] !== 0x2f) malformed("webp: VP8L signature");
  const bits = le32(body, 1);
  return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
}

/** One RIFF chunk, padded to an even length. */
function riffChunk(fourcc: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + data.length + (data.length & 1));
  out.set(new TextEncoder().encode(fourcc), 0);
  new DataView(out.buffer).setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

/**
 * A simple file keeps its one VP8 or VP8L chunk. An extended file keeps the chunks in `WEBP_KEEP`; an EXIF chunk
 * becomes a minimal EXIF with the orientation, or goes when the orientation is the default; XMP and unknown
 * chunks go. The VP8X flags and the RIFF size are rewritten to match, and bytes past the RIFF size are dropped.
 */
function cleanWebp(b: Uint8Array): CleanImage {
  need(b, 12, "webp: RIFF header");
  if (ascii(b, 0, 4) !== "RIFF" || ascii(b, 8, 4) !== "WEBP") malformed("webp: RIFF header");
  const riffEnd = 8 + le32(b, 4);
  if (riffEnd < 20 || riffEnd % 2) malformed("webp: RIFF size");
  need(b, riffEnd, "webp: RIFF body");
  const chunks: { fourcc: string; body: Uint8Array; raw: Uint8Array }[] = [];
  for (let i = 12; i < riffEnd;) {
    if (i + 8 > riffEnd) malformed("webp: chunk header past the RIFF size");
    const size = le32(b, i + 4);
    const end = i + 8 + size + (size & 1);
    if (end > riffEnd) malformed("webp: chunk past the RIFF size");
    chunks.push({
      fourcc: ascii(b, i, 4),
      body: b.subarray(i + 8, i + 8 + size),
      raw: b.subarray(i, end),
    });
    i = end;
  }
  const first = chunks[0]!;
  if (first.fourcc === "VP8 ") {
    const s = vp8Size(first.body);
    if (!s.width || !s.height) malformed("webp: size");
    return { bytes: join([riffHeader(first.raw.length), first.raw]), ...s };
  }
  if (first.fourcc === "VP8L")
    return {
      bytes: join([riffHeader(first.raw.length), first.raw]),
      ...vp8lSize(first.body),
    };
  if (first.fourcc !== "VP8X") malformed(`webp: first chunk ${first.fourcc}`);
  if (first.body.length < 10) malformed("webp: VP8X size");
  const flags = first.body[0]!;
  const canvas = {
    width: le24(first.body, 4) + 1,
    height: le24(first.body, 7) + 1,
  };
  const image = chunks.find((c) => c.fourcc === "VP8 " || c.fourcc === "VP8L");
  if (flags & VP8X_ANIMATION) {
    if (!chunks.some((c) => c.fourcc === "ANMF")) malformed("webp: animation without frames");
  } else if (!image) malformed("webp: no image data");
  else if (image.fourcc === "VP8 ") vp8Size(image.body);
  else vp8lSize(image.body);
  let orientation = 1;
  let exifSeen = false;
  const kept: Uint8Array[] = [];
  for (const c of chunks.slice(1)) {
    if (c.fourcc === "VP8X") malformed("webp: a second VP8X");
    if (c.fourcc === "EXIF" && !exifSeen) {
      exifSeen = true;
      orientation = exifOrientation(startsWith(c.body, "Exif\0\0") ? c.body.subarray(6) : c.body);
      if (orientation !== 1) kept.push(riffChunk("EXIF", orientationTiff(orientation)));
    } else if (WEBP_KEEP.has(c.fourcc)) kept.push(c.raw);
  }
  const vp8x = first.raw.slice();
  vp8x[8] =
    (flags & ~(VP8X_EXIF | VP8X_XMP | VP8X_ICC)) |
    (orientation !== 1 ? VP8X_EXIF : 0) |
    (chunks.some((c) => c.fourcc === "ICCP") ? VP8X_ICC : 0);
  kept.unshift(vp8x);
  const bodyLength = kept.reduce((n, p) => n + p.length, 0);
  return {
    bytes: join([riffHeader(bodyLength), ...kept]),
    ...displayed(canvas.width, canvas.height, orientation),
  };
}

function riffHeader(bodyLength: number): Uint8Array {
  const out = new Uint8Array(12);
  out.set(new TextEncoder().encode("RIFF"), 0);
  new DataView(out.buffer).setUint32(4, 4 + bodyLength, true);
  out.set(new TextEncoder().encode("WEBP"), 8);
  return out;
}

// ---------------------------------------------------------------- GIF

// Application extensions that change how the image plays or its colour: looping and the ICC profile.
const GIF_APPS = new Set(["NETSCAPE2.0", "ANIMEXTS1.0", "ICCRGBG1012"]);

/** The index just past a run of GIF data sub-blocks starting at `i`. */
function subBlocks(b: Uint8Array, i: number): number {
  for (;;) {
    need(b, i + 1, "gif: data block");
    const n = b[i]!;
    i += 1 + n;
    if (!n) return i;
  }
}

/**
 * Keeps the header, colour tables, images, graphic control and plain text extensions, the looping and ICC
 * application extensions and the trailer; comments, other application extensions (XMP among them) and bytes
 * after the trailer are dropped.
 */
function cleanGif(b: Uint8Array): CleanImage {
  need(b, 13, "gif: header");
  const version = ascii(b, 0, 6);
  if (version !== "GIF87a" && version !== "GIF89a") malformed("gif: header");
  const size = { width: le16(b, 6), height: le16(b, 8) };
  if (!size.width || !size.height) malformed("gif: size");
  let i = 13 + (b[10]! & 0x80 ? 3 << ((b[10]! & 7) + 1) : 0);
  need(b, i, "gif: colour table");
  const out: Uint8Array[] = [b.subarray(0, i)];
  let images = 0;
  for (;;) {
    need(b, i + 1, "gif: block");
    const intro = b[i]!;
    if (intro === 0x3b) {
      if (!images) malformed("gif: no image");
      out.push(b.subarray(i, i + 1));
      break;
    }
    if (intro === 0x2c) {
      need(b, i + 10, "gif: image descriptor");
      let j = i + 10 + (b[i + 9]! & 0x80 ? 3 << ((b[i + 9]! & 7) + 1) : 0);
      need(b, j + 1, "gif: image data");
      const codeSize = b[j]!;
      if (codeSize < 2 || codeSize > 11) malformed("gif: code size");
      j = subBlocks(b, j + 1);
      out.push(b.subarray(i, j));
      images++;
      i = j;
    } else if (intro === 0x21) {
      need(b, i + 2, "gif: extension");
      const label = b[i + 1]!;
      const end = subBlocks(b, i + 2);
      const app = label === 0xff && b[i + 2] === 11 ? ascii(b, i + 3, 11) : "";
      if (label === 0xf9 || label === 0x01 || GIF_APPS.has(app)) out.push(b.subarray(i, end));
      i = end;
    } else malformed(`gif: block 0x${intro.toString(16)}`);
  }
  return { bytes: join(out), ...size };
}

// ---------------------------------------------------------------- SVG

const NAME = /^[A-Za-z_][\w.:-]*/;

function refused(what: string): never {
  throw new ImageInvalid("svg-refused", what);
}

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const decodeText = (s: string) => decodeSvgText(s, refused);
const svgAttribute = (element: string, name: string, value: string) =>
  allowedAttribute(element, name, value, refused);

const svgLength = (v: string | undefined) => {
  const m = v?.trim().match(/^(\d+(?:\.\d+)?)(px)?$/);
  return m ? Math.round(Number(m[1])) || null : null;
};

/**
 * Rebuilds the document from the elements and attributes of the allowlist (`research/assets.md` §4.5) and
 * refuses everything else, naming it: scripts, `foreignObject`, `image`, `style`, animation, event attributes,
 * any `href` but a local `#id`, `url()` to anything but `#id`, DOCTYPE and entities, processing instructions, and
 * text outside `title` and `desc`. Comments and the XML declaration are dropped; attributes come out sorted.
 */
function cleanSvg(b: Uint8Array): CleanImage {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(b);
  } catch {
    return refused("svg: not UTF-8");
  }
  let out = "";
  const stack: string[] = [];
  let root: Record<string, string> | null = null;
  let closed = false;
  let i = 0;
  const declaration = text.match(
    /^<\?xml\s+version\s*=\s*["']1\.\d["'](\s+encoding\s*=\s*["']utf-8["'])?(\s+standalone\s*=\s*["'](yes|no)["'])?\s*\?>/i,
  );
  if (declaration) i = declaration[0].length;
  while (i < text.length) {
    const lt = text.indexOf("<", i);
    const run = text.slice(i, lt < 0 ? text.length : lt);
    if (run) {
      const top = stack[stack.length - 1];
      if (top === "title" || top === "desc") out += escapeXml(decodeText(run));
      else if (run.trim()) refused(`svg: text outside title and desc`);
    }
    if (lt < 0) break;
    i = lt;
    if (text.startsWith("<!--", i)) {
      const end = text.indexOf("-->", i + 4);
      if (end < 0) malformed("svg: unterminated comment");
      i = end + 3;
      continue;
    }
    if (text.startsWith("<!", i)) refused(`svg: ${text.slice(i, i + 9)}`);
    if (text.startsWith("<?", i)) refused("svg: processing instruction");
    if (text.startsWith("</", i)) {
      const name = text.slice(i + 2).match(NAME)?.[0] ?? "";
      const close = text.slice(i + 2 + name.length).match(/^\s*>/);
      if (!close || stack.pop() !== name) malformed(`svg: </${name}>`);
      out += `</${name}>`;
      i += 2 + name.length + close[0].length;
      if (!stack.length) closed = true;
      continue;
    }
    const name = text.slice(i + 1).match(NAME)?.[0] ?? "";
    if (!name) malformed("svg: tag without a name");
    if (closed) refused(`svg: <${name}> after the root`);
    if (!SVG_ELEMENTS.has(name)) refused(`svg: element <${name}>`);
    if (!stack.length && name !== "svg") refused(`svg: root element <${name}>`);
    const parent = stack[stack.length - 1];
    if (parent === "title" || parent === "desc") refused(`svg: <${name}> inside <${parent}>`);
    if (stack.length >= SVG_MAX_DEPTH) refused("svg: nesting too deep");
    i += 1 + name.length;
    const attributes: Record<string, string> = {};
    let selfClosing = false;
    for (;;) {
      const space = text.slice(i).match(/^\s*/)![0];
      i += space.length;
      if (text.startsWith("/>", i)) {
        selfClosing = true;
        i += 2;
        break;
      }
      if (text.startsWith(">", i)) {
        i += 1;
        break;
      }
      if (i >= text.length) malformed(`svg: <${name}> not closed`);
      const attribute = text.slice(i).match(/^([A-Za-z_][\w.:-]*)\s*=\s*("([^"<]*)"|'([^'<]*)')/);
      if (!attribute || !space) malformed(`svg: attribute syntax in <${name}>`);
      const attributeName = attribute[1]!;
      if (attributeName in attributes) malformed(`svg: ${attributeName} twice on <${name}>`);
      attributes[attributeName] = decodeText(attribute[3] ?? attribute[4] ?? "");
      i += attribute[0].length;
    }
    const kept: [string, string][] = [];
    for (const [k, v] of Object.entries(attributes)) {
      const a = svgAttribute(name, k, v);
      if (a) {
        if (kept.some(([n]) => n === a[0])) malformed(`svg: ${a[0]} twice on <${name}>`);
        kept.push(a);
      }
    }
    if (!stack.length) {
      root = attributes;
      kept.push(["xmlns", SVG_NS]);
    }
    kept.sort(([a], [z]) => (a < z ? -1 : a > z ? 1 : 0));
    out += `<${name}${kept.map(([k, v]) => ` ${k}="${escapeXml(v)}"`).join("")}${selfClosing ? "/>" : ">"}`;
    if (!selfClosing) stack.push(name);
    else if (!stack.length) closed = true;
  }
  if (!root || stack.length) malformed("svg: document not closed");
  let width = svgLength(root.width);
  let height = svgLength(root.height);
  const box = root.viewBox
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (
    (width === null || height === null) &&
    box?.length === 4 &&
    box.every((n) => Number.isFinite(n)) &&
    box[2]! > 0 &&
    box[3]! > 0
  ) {
    width ??= Math.round(height !== null ? (height * box[2]!) / box[3]! : box[2]!);
    height ??= Math.round((width * box[3]!) / box[2]!);
  }
  return {
    bytes: new TextEncoder().encode(out),
    width: width && height ? width : null,
    height: width && height ? height : null,
  };
}
