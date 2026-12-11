import { test } from "vitest";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { cleanImage, exifOrientation, ImageInvalid, orientationTiff, pngChunk } from "./image-meta";

// A corpus of small images built byte by byte: each carries the metadata a phone writes (GPS EXIF, XMP, text,
// comments), a colour profile and an orientation, and each case checks the exact bytes that remain.

const bytes = (...parts: (Uint8Array | number[] | string)[]) =>
  Buffer.concat(
    parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))),
  );
const u16be = (n: number) => [n >> 8, n & 0xff];
const u32le = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24];
const hasText = (b: Uint8Array, text: string) =>
  Buffer.from(b).includes(Buffer.from(text, "latin1"));

const GPS_MARK = "GPS-51.5007N-0.1246W";
const CAMERA_MARK = "PhoneCam X";
const XMP_MARK =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:Description photoshop:City="London"/></x:xmpmeta>';
const ICC = bytes("ICC-PROFILE-BYTES-sRGB-IEC61966-2.1");

/** A little-endian TIFF block: Make, Orientation, DateTime, and a GPS IFD holding a latitude. */
function exifTiff(orientation: number): Buffer {
  const make = bytes(CAMERA_MARK, [0]);
  const date = bytes("2026:11:27 10:00:00", [0]);
  const gps = bytes(GPS_MARK, [0]);
  // Header 8, IFD0 2 + 4 * 12 + 4 = 54, then the GPS IFD 2 + 12 + 4 = 18, then the values.
  const ifd0 = 8;
  const gpsIfd = ifd0 + 54;
  const makeAt = gpsIfd + 18;
  const dateAt = makeAt + make.length;
  const gpsAt = dateAt + date.length;
  const entry = (tag: number, type: number, count: number, value: number[]) => [
    tag & 0xff,
    tag >> 8,
    type,
    0,
    ...u32le(count),
    ...value,
  ];
  return bytes(
    "II",
    [42, 0],
    u32le(ifd0),
    [4, 0],
    entry(0x010f, 2, make.length, u32le(makeAt)),
    entry(0x0112, 3, 1, [orientation, 0, 0, 0]),
    entry(0x0132, 2, date.length, u32le(dateAt)),
    entry(0x8825, 4, 1, u32le(gpsIfd)),
    u32le(0),
    [1, 0],
    entry(0x0001, 2, gps.length, u32le(gpsAt)),
    u32le(0),
    make,
    date,
    gps,
  );
}

// ---------------------------------------------------------------- JPEG

const segment = (marker: number, body: Uint8Array | number[] | string) => {
  const b = bytes(body);
  return bytes([0xff, marker], u16be(b.length + 2), b);
};
const JFIF = segment(0xe0, bytes("JFIF", [0, 1, 2, 1, 0, 72, 0, 72, 1, 1], [9, 9, 9]));
const JFIF_KEPT = bytes([0xff, 0xe0, 0, 16], "JFIF", [0, 1, 2, 1, 0, 72, 0, 72, 0, 0]);
const DQT = segment(0xdb, [0, ...Array.from({ length: 64 }, (_, k) => k + 1)]);
const SOF = segment(0xc0, [8, ...u16be(4), ...u16be(8), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
const DHT = segment(0xc4, [0, 0, 1, ...Array(15).fill(0), 0]);
const SOS = segment(0xda, [3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0]);
// Entropy data with a stuffed 0xFF00, a restart marker and a fill byte before EOI.
const SCAN = bytes([0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56, 0xff]);
const EOI = bytes([0xff, 0xd9]);
const APP1_EXIF = (o: number) => segment(0xe1, bytes("Exif", [0, 0], exifTiff(o)));
const APP1_XMP = segment(0xe1, bytes("http://ns.adobe.com/xap/1.0/", [0], XMP_MARK));
const APP2_ICC = segment(0xe2, bytes("ICC_PROFILE", [0, 1, 1], ICC));
const APP2_MPF = segment(0xe2, bytes("MPF", [0], "multi-picture index"));
const APP13_IPTC = segment(0xed, bytes("Photoshop 3.0", [0], "8BIM city=London"));
const APP14_ADOBE = segment(0xee, bytes("Adobe", [0, 100, 0, 0, 0, 0, 1]));
const COM = segment(0xfe, "shot by someone at home");
// A Multi-Picture file appends a second image after EOI, with its own EXIF.
const TRAILER = bytes([0xff, 0xd8], APP1_EXIF(1), EOI);
const MINIMAL_APP1 = (o: number) => bytes([0xff, 0xe1, 0, 34], "Exif", [0, 0], orientationTiff(o));

const jpeg = (orientation = 6) =>
  bytes(
    [0xff, 0xd8],
    JFIF,
    APP1_EXIF(orientation),
    APP1_XMP,
    APP2_ICC,
    APP2_MPF,
    APP13_IPTC,
    APP14_ADOBE,
    COM,
    DQT,
    SOF,
    DHT,
    SOS,
    SCAN,
    EOI,
    TRAILER,
  );

test("jpeg: GPS EXIF, XMP, IPTC, MPF and comments go; ICC, Adobe, tables and scans stay byte for byte", () => {
  const out = cleanImage("image/jpeg", jpeg());
  assert.deepEqual(
    Buffer.from(out.bytes),
    bytes(
      [0xff, 0xd8],
      JFIF_KEPT,
      MINIMAL_APP1(6),
      APP2_ICC,
      APP14_ADOBE,
      DQT,
      SOF,
      DHT,
      SOS,
      SCAN,
      EOI,
    ),
  );
  for (const mark of [GPS_MARK, CAMERA_MARK, "London", "2026:11:27", "someone", "MPF"])
    assert.ok(!hasText(out.bytes, mark), mark);
  // Orientation 6 turns the 8 x 4 frame a quarter.
  assert.deepEqual([out.width, out.height], [4, 8]);
  assert.equal(exifOrientation(out.bytes.subarray(2 + 18 + 10)), 6);
});

test("jpeg: an EXIF whose orientation is the default goes entirely", () => {
  const out = cleanImage("image/jpeg", bytes([0xff, 0xd8], APP1_EXIF(1), DQT, SOF, SOS, SCAN, EOI));
  assert.deepEqual(Buffer.from(out.bytes), bytes([0xff, 0xd8], DQT, SOF, SOS, SCAN, EOI));
  assert.deepEqual([out.width, out.height], [8, 4]);
});

test("jpeg: an unreadable EXIF block goes and leaves the default orientation", () => {
  const out = cleanImage(
    "image/jpeg",
    bytes([0xff, 0xd8], segment(0xe1, bytes("Exif", [0, 0], "II*\0garbage")), SOF, SOS, SCAN, EOI),
  );
  assert.deepEqual(Buffer.from(out.bytes), bytes([0xff, 0xd8], SOF, SOS, SCAN, EOI));
});

test("jpeg: no frame, a scan before the frame, a second frame or an unknown marker is malformed", () => {
  const fault = (b: Uint8Array) =>
    assert.throws(
      () => cleanImage("image/jpeg", b),
      (e) => e instanceof ImageInvalid && e.fault === "malformed",
    );
  fault(bytes([0xff, 0xd8], DQT, EOI));
  fault(bytes([0xff, 0xd8], SOS, SCAN, EOI));
  fault(bytes([0xff, 0xd8], SOF, SOF, SOS, SCAN, EOI));
  fault(bytes([0xff, 0xd8], segment(0xf3, [1]), SOF, SOS, SCAN, EOI));
  fault(bytes([0xff, 0xd8], segment(0xc0, [8, 0, 0, 0, 8, 1, 1, 0x11, 0]), SOS, SCAN, EOI));
});

// ---------------------------------------------------------------- PNG

const PNG_SIGNATURE = bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const chunk = (type: string, data: Uint8Array | number[] | string) =>
  Buffer.from(pngChunk(type, bytes(data)));
// 3 x 2, 8-bit greyscale.
const IHDR = chunk("IHDR", [0, 0, 0, 3, 0, 0, 0, 2, 8, 0, 0, 0, 0]);
const IDAT = chunk("IDAT", deflateSync(bytes([0, 1, 2, 3, 0, 4, 5, 6])));
const IEND = chunk("IEND", []);
const ICCP = chunk("iCCP", bytes("sRGB", [0, 0], deflateSync(ICC)));
const GAMA = chunk("gAMA", [0, 0, 0xb1, 0x8f]);
const TEXT = chunk("tEXt", bytes("Author", [0], CAMERA_MARK));
const ITXT = chunk("iTXt", bytes("XML:com.adobe.xmp", [0, 0, 0, 0, 0], XMP_MARK));
const ZTXT = chunk("zTXt", bytes("Comment", [0, 0], deflateSync(Buffer.from(GPS_MARK))));
const TIME = chunk("tIME", [0x07, 0xea, 11, 27, 10, 0, 0]);
const PHYS = chunk("pHYs", [0, 0, 0x0b, 0x13, 0, 0, 0x0b, 0x13, 1]);
const EXIF_PNG = (o: number) => chunk("eXIf", exifTiff(o));

const png = () =>
  bytes(
    PNG_SIGNATURE,
    IHDR,
    ICCP,
    GAMA,
    TEXT,
    ITXT,
    EXIF_PNG(6),
    TIME,
    PHYS,
    IDAT,
    ZTXT,
    IEND,
    "trailing",
  );

test("png: text, XMP, tIME and pHYs go; iCCP and gAMA stay; eXIf keeps only the orientation", () => {
  const out = cleanImage("image/png", png());
  assert.deepEqual(
    Buffer.from(out.bytes),
    bytes(PNG_SIGNATURE, IHDR, ICCP, GAMA, chunk("eXIf", orientationTiff(6)), IDAT, IEND),
  );
  for (const mark of [GPS_MARK, CAMERA_MARK, "xmpmeta", "tIME", "trailing"])
    assert.ok(!hasText(out.bytes, mark), mark);
  assert.deepEqual([out.width, out.height], [2, 3]);
});

test("png: an eXIf with the default orientation, or one after the image data, goes", () => {
  assert.deepEqual(
    Buffer.from(cleanImage("image/png", bytes(PNG_SIGNATURE, IHDR, EXIF_PNG(1), IDAT, IEND)).bytes),
    bytes(PNG_SIGNATURE, IHDR, IDAT, IEND),
  );
  const late = cleanImage("image/png", bytes(PNG_SIGNATURE, IHDR, IDAT, EXIF_PNG(6), IEND));
  assert.deepEqual(Buffer.from(late.bytes), bytes(PNG_SIGNATURE, IHDR, IDAT, IEND));
  assert.deepEqual([late.width, late.height], [3, 2]);
});

test("png: a bad CRC, an unknown critical chunk, no IHDR first or no image data is malformed", () => {
  const fault = (b: Uint8Array) =>
    assert.throws(
      () => cleanImage("image/png", b),
      (e) => e instanceof ImageInvalid && e.fault === "malformed",
    );
  const badCrc = Buffer.from(IDAT);
  badCrc[badCrc.length - 1]! ^= 1;
  fault(bytes(PNG_SIGNATURE, IHDR, badCrc, IEND));
  fault(bytes(PNG_SIGNATURE, IHDR, chunk("ABCD", [1]), IDAT, IEND));
  fault(bytes(PNG_SIGNATURE, IDAT, IHDR, IEND));
  fault(bytes(PNG_SIGNATURE, IHDR, IEND));
  fault(bytes(PNG_SIGNATURE, chunk("IHDR", [0, 0, 0, 0, 0, 0, 0, 2, 8, 0, 0, 0, 0]), IDAT, IEND));
});

// ---------------------------------------------------------------- WebP

const riff = (fourcc: string, data: Uint8Array | number[] | string) => {
  const b = bytes(data);
  return bytes(fourcc, u32le(b.length), b, b.length % 2 ? [0] : []);
};
const webpFile = (...chunks: Buffer[]) => {
  const body = bytes(...chunks);
  return bytes("RIFF", u32le(4 + body.length), "WEBP", body);
};
// A 4 x 3 key frame header and an odd-length payload, so the chunk carries a pad byte.
const VP8 = riff("VP8 ", [0x10, 0x02, 0x00, 0x9d, 0x01, 0x2a, 4, 0, 3, 0, 1, 2, 3]);
const VP8L = riff("VP8L", [0x2f, ...u32le(3 | (2 << 14)), 0]);
const vp8x = (flags: number) => riff("VP8X", [flags, 0, 0, 0, 3, 0, 0, 2, 0, 0]);
const ICCP_WEBP = riff("ICCP", ICC);
const ALPH = riff("ALPH", [0, 9, 9, 9]);
const EXIF_WEBP = (o: number) => riff("EXIF", bytes("Exif", [0, 0], exifTiff(o)));
const XMP_WEBP = riff("XMP ", XMP_MARK);

test("webp: EXIF and XMP go, ICCP and ALPH stay, the flags and RIFF size match what remains", () => {
  const out = cleanImage(
    "image/webp",
    bytes(
      webpFile(
        vp8x(0x20 | 0x10 | 0x08 | 0x04),
        ICCP_WEBP,
        ALPH,
        VP8,
        EXIF_WEBP(6),
        XMP_WEBP,
        riff("ZZZZ", "unknown"),
      ),
      "trailing",
    ),
  );
  assert.deepEqual(
    Buffer.from(out.bytes),
    webpFile(vp8x(0x20 | 0x10 | 0x08), ICCP_WEBP, ALPH, VP8, riff("EXIF", orientationTiff(6))),
  );
  for (const mark of [GPS_MARK, CAMERA_MARK, "xmpmeta", "unknown", "trailing"])
    assert.ok(!hasText(out.bytes, mark), mark);
  assert.deepEqual([out.width, out.height], [3, 4]);
});

test("webp: an EXIF with the default orientation goes and clears its flag; a simple file keeps its one chunk", () => {
  const out = cleanImage("image/webp", webpFile(vp8x(0x08), VP8, EXIF_WEBP(1)));
  assert.deepEqual(Buffer.from(out.bytes), webpFile(vp8x(0), VP8));
  const lossless = cleanImage("image/webp", webpFile(VP8L));
  assert.deepEqual(Buffer.from(lossless.bytes), webpFile(VP8L));
  assert.deepEqual([lossless.width, lossless.height], [4, 3]);
  assert.deepEqual(Buffer.from(cleanImage("image/webp", webpFile(VP8)).bytes), webpFile(VP8));
});

test("webp: no image data, a chunk past the RIFF size or a broken frame header is malformed", () => {
  const fault = (b: Uint8Array) =>
    assert.throws(
      () => cleanImage("image/webp", b),
      (e) => e instanceof ImageInvalid && e.fault === "malformed",
    );
  fault(webpFile(vp8x(0), ICCP_WEBP));
  fault(webpFile(riff("VP8 ", [0x10, 0x02, 0x00, 0x9d, 0x01, 0x2b, 4, 0, 3, 0])));
  fault(webpFile(riff("VP8L", [0x2e, 0, 0, 0, 0])));
  const short = webpFile(VP8);
  short.writeUInt32LE(short.readUInt32LE(4) - 4, 4);
  fault(short.subarray(0, short.length - 4));
});

// ---------------------------------------------------------------- GIF

const GIF_HEAD = bytes("GIF89a", [5, 0, 3, 0, 0x80, 0, 0], [0, 0, 0, 255, 255, 255]);
const GCE = bytes([0x21, 0xf9, 4, 0, 10, 0, 0, 0]);
const LOOP = bytes([0x21, 0xff, 11], "NETSCAPE2.0", [3, 1, 0, 0, 0]);
const GIF_XMP = bytes([0x21, 0xff, 11], "XMP DataXMP", [XMP_MARK.length], XMP_MARK, [0]);
const GIF_COMMENT = bytes([0x21, 0xfe, GPS_MARK.length], GPS_MARK, [0]);
const IMAGE = bytes([0x2c, 0, 0, 0, 0, 5, 0, 3, 0, 0], [2, 2, 0x4c, 0x01, 0]);

test("gif: comments and XMP go; the looping extension, graphic control and images stay", () => {
  const out = cleanImage(
    "image/gif",
    bytes(GIF_HEAD, GIF_COMMENT, LOOP, GIF_XMP, GCE, IMAGE, GCE, IMAGE, [0x3b], "trailing"),
  );
  assert.deepEqual(Buffer.from(out.bytes), bytes(GIF_HEAD, LOOP, GCE, IMAGE, GCE, IMAGE, [0x3b]));
  for (const mark of [GPS_MARK, "xmpmeta", "trailing"]) assert.ok(!hasText(out.bytes, mark), mark);
  assert.deepEqual([out.width, out.height], [5, 3]);
});

test("gif: no image, an unknown block or a bad version is malformed", () => {
  const fault = (b: Uint8Array) =>
    assert.throws(
      () => cleanImage("image/gif", b),
      (e) => e instanceof ImageInvalid && e.fault === "malformed",
    );
  fault(bytes(GIF_HEAD, [0x3b]));
  fault(bytes(GIF_HEAD, [0x99], IMAGE, [0x3b]));
  fault(bytes("GIF88a", GIF_HEAD.subarray(6), IMAGE, [0x3b]));
});

// ---------------------------------------------------------------- signatures

test("bytes of another format are malformed for the type named", () => {
  const cases: [string, Uint8Array][] = [
    ["image/png", jpeg()],
    ["image/jpeg", png()],
    ["image/webp", png()],
    ["image/gif", webpFile(VP8)],
    ["image/svg+xml", png()],
  ];
  for (const [type, b] of cases)
    assert.throws(
      () => cleanImage(type, b),
      (e) => e instanceof ImageInvalid && e.fault !== "truncated",
      type,
    );
});

// ---------------------------------------------------------------- SVG

const svg = (s: string) => cleanImage("image/svg+xml", Buffer.from(s, "utf8"));
const svgText = (s: string) => Buffer.from(svg(s).bytes).toString("utf8");

test("svg: the allowlist rebuilds the document with sorted attributes, a namespace and local references", () => {
  const input =
    '<?xml version="1.0" encoding="UTF-8"?>\n<!-- exported -->\n' +
    '<svg xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 40 20" width="80" xmlns="http://www.w3.org/2000/svg">\n' +
    "  <title>Tom &amp; Jerry</title>\n" +
    '  <defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient><path id="p" d="M0 0h4"/></defs>\n' +
    '  <rect y=\'1\' x="2" fill="url(#g)" width="3" height="4"/>\n' +
    '  <use xlink:href="#p" transform="translate(1 2)"/>\n' +
    "</svg>\n";
  assert.equal(
    svgText(input),
    '<svg viewBox="0 0 40 20" width="80" xmlns="http://www.w3.org/2000/svg"><title>Tom &amp; Jerry</title>' +
      '<defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient><path d="M0 0h4" id="p"/></defs>' +
      '<rect fill="url(#g)" height="4" width="3" x="2" y="1"/><use href="#p" transform="translate(1 2)"/></svg>',
  );
  assert.deepEqual([svg(input).width, svg(input).height], [80, 40]);
  assert.deepEqual(
    [
      svg('<svg xmlns="http://www.w3.org/2000/svg"/>').width,
      svg('<svg xmlns="http://www.w3.org/2000/svg"/>').height,
    ],
    [null, null],
  );
});

test("svg: the attack corpus is refused, naming what it refused", () => {
  const attacks: [string, RegExp][] = [
    ["<svg><script>alert(1)</script></svg>", /<script>/],
    ['<svg onload="alert(1)"/>', /onload/],
    ['<svg><use href="javascript:alert(1)"/></svg>', /javascript/],
    ['<svg><use href="https://evil.example/a.svg#x"/></svg>', /evil/],
    ['<svg><use xlink:href="data:image/svg+xml,&lt;svg/&gt;#a"/></svg>', /data:/],
    ["<svg><foreignObject><div/></foreignObject></svg>", /foreignObject/],
    [
      '<!DOCTYPE svg [<!ENTITY a "aaaaaaaa"><!ENTITY b "&a;&a;&a;">]><svg><title>&b;</title></svg>',
      /DOCTYPE/,
    ],
    ["<svg><title>&b;</title></svg>", /&b;/],
    ['<svg><rect fill="url(https://evil.example/p.png)"/></svg>', /url\(https/],
    ['<svg><rect fill="url( #g)"/></svg>', /url\( #g/],
    ['<svg><image href="data:image/png;base64,AAAA"/></svg>', /<image>/],
    ['<svg><rect style="fill:url(https://evil.example)"/></svg>', /style/],
    ["<svg><style>rect{fill:red}</style></svg>", /<style>/],
    ['<svg><rect><animate attributeName="x"/></rect></svg>', /<animate>/],
    ['<svg><set attributeName="href" to="javascript:alert(1)"/></svg>', /<set>/],
    ['<?xml-stylesheet href="evil.css"?><svg/>', /processing instruction/],
    ["<svg>hello</svg>", /text outside/],
    ['<svg><a href="https://evil.example"><rect/></a></svg>', /<a>/],
    ['<svg><rect class="x"/></svg>', /class/],
    ['<svg xmlns="http://www.w3.org/1999/xhtml"/>', /xhtml/],
    ["<html><svg/></html>", /<html>/],
    ["<svg><![CDATA[<script>]]></svg>", /CDATA/],
  ];
  for (const [input, named] of attacks)
    assert.throws(
      () => svg(input),
      (e) => e instanceof ImageInvalid && e.fault === "svg-refused" && named.test(e.message),
      input,
    );
});

test("svg: an unclosed or crossed document is malformed", () => {
  for (const input of ["<svg><g></svg>", "<svg><g>", '<svg width="1', "<svg><g></g></svg><svg/>"])
    assert.throws(
      () => svg(input),
      (e) => e instanceof ImageInvalid,
      input,
    );
});

// ---------------------------------------------------------------- truncation and fuzz

const CORPUS: [string, Uint8Array][] = [
  ["image/jpeg", jpeg()],
  ["image/png", png()],
  ["image/webp", webpFile(vp8x(0x28), ICCP_WEBP, VP8, EXIF_WEBP(6), XMP_WEBP)],
  ["image/webp", webpFile(VP8L)],
  ["image/gif", bytes(GIF_HEAD, GIF_COMMENT, LOOP, GCE, IMAGE, [0x3b])],
];

test("every truncation of every image is refused as truncated or malformed, never stored half-parsed", () => {
  for (const [type, full] of CORPUS) {
    // Bytes past the end marker are dropped, so cutting only those still parses; every cut before it is refused.
    const kept = cleanImage(type, full).bytes;
    for (let n = 0; n < full.length; n++) {
      const cut = full.subarray(0, n);
      let out: Uint8Array;
      try {
        out = cleanImage(type, cut).bytes;
      } catch (e) {
        assert.ok(e instanceof ImageInvalid, `${type} cut at ${n}: ${String(e)}`);
        continue;
      }
      assert.deepEqual(
        Buffer.from(out),
        Buffer.from(kept),
        `${type} cut at ${n} parsed to something else`,
      );
    }
  }
});

test("random truncations and byte changes throw only ImageInvalid, and a cleaned image cleans to itself", () => {
  let seed = 0x9e3779b9;
  const random = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 0x100000000;
  };
  const corpus: [string, Uint8Array][] = [
    ...CORPUS,
    [
      "image/svg+xml",
      Buffer.from(
        '<svg viewBox="0 0 4 4"><title>a &lt; b</title><g fill="url(#x)"><path d="M0 0"/></g></svg>',
      ),
    ],
  ];
  let accepted = 0;
  for (let round = 0; round < 4000; round++) {
    const [type, full] = corpus[Math.floor(random() * corpus.length)]!;
    const mutated = Buffer.from(full.subarray(0, Math.floor(random() * (full.length + 1))));
    for (let k = Math.floor(random() * 4); k > 0 && mutated.length; k--)
      mutated[Math.floor(random() * mutated.length)] = Math.floor(random() * 256);
    let out: Uint8Array;
    try {
      out = cleanImage(type, mutated).bytes;
    } catch (e) {
      assert.ok(e instanceof ImageInvalid, `${type} round ${round}: ${String(e)}`);
      continue;
    }
    accepted++;
    assert.deepEqual(
      Buffer.from(cleanImage(type, out).bytes),
      Buffer.from(out),
      `${type} round ${round} is not stable`,
    );
  }
  assert.ok(accepted > 0);
});
