import { Grid, Image, imageOptions } from "../../../src/index.js";
import type { Example } from "../../types.js";

// Drawn scenes as data URIs, so the showcase needs no network.
const scene = (sky: string, hill: string, sun: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs><rect width="160" height="90" fill="url(#s)"/><circle cx="118" cy="30" r="13" fill="${sun}"/><path d="M0 70 Q40 40 80 62 T160 52 V90 H0z" fill="${hill}"/><path d="M0 80 Q50 60 100 78 T160 74 V90 H0z" fill="${hill}" opacity="0.7"/></svg>`,
  )}`;
const SCENES = [scene("#7fb2e5", "#2e6b4f", "#f6c453"), scene("#f2a481", "#6b3e75", "#ffe08a"), scene("#9ad0c2", "#245a6b", "#fff4c2")];

export default [
  {
    name: "Ratios",
    render: () => (
      <div className="showcase-row">
        {imageOptions.ratio
          .filter((r) => r !== "auto")
          .map((r, i) => (
            <div key={r} className="showcase-stack" data-ratio-sample={r}>
              <Image loading="eager" src={SCENES[i % 3]} alt={`Hills at sunset, ${r}`} ratio={r} sizing="intrinsic" width={160} />
            </div>
          ))}
      </div>
    ),
  },
  {
    name: "Corners and fit",
    render: () => (
      <div className="showcase-row">
        {imageOptions.corner.map((c, i) => (
          <Image loading="eager" key={c} src={SCENES[i % 3]} alt="" ratio="square" corner={c} sizing="intrinsic" width={96} />
        ))}
        {imageOptions.fit.map((f) => (
          <Image loading="eager" key={f} src={SCENES[1]} alt="" ratio="square" fit={f} sizing="intrinsic" width={96} />
        ))}
      </div>
    ),
  },
  {
    name: "Loading: the frame holds each ratio until the picture arrives",
    render: () => (
      <Grid columns="2/4" gap="md">
        {imageOptions.ratio
          .filter((r) => r !== "auto")
          .map((r) => (
            <Image key={r} state="loading" alt={`Trail map, ${r}`} ratio={r} />
          ))}
      </Grid>
    ),
  },
  {
    // Each encoding draws a different scene, so the picture shows which one the browser took: AVIF first.
    name: "Modern formats with a fallback",
    render: () => (
      <Grid columns="2/4" gap="md">
        <Image
          loading="eager"
          src={SCENES[2]}
          sources={[
            { type: "image/avif", srcSet: `${SCENES[0]} 160w` },
            { type: "image/webp", srcSet: `${SCENES[1]} 160w` },
          ]}
          sizes="(min-width: 600px) 25vw, 50vw"
          width={160}
          height={90}
          alt="Hills under a blue sky"
          ratio="wide"
        />
      </Grid>
    ),
  },
] satisfies Example[];
