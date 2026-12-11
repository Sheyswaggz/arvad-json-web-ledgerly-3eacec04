"use client";
import {
  useState,
  type ImgHTMLAttributes,
  type Ref,
  type RefCallback,
} from "react";
import { cx } from "../../lib/cx.js";
import {
  imageAttributes,
  imageCopy,
  type ImageVariantProps,
} from "./variants.js";

/** One encoding of the picture for <picture>: the browser takes the first type it decodes. */
export interface ImageSource {
  type: "image/avif" | "image/webp";
  /** Candidate files with their widths: "/a-480.avif 480w, /a-960.avif 960w". */
  srcSet: string;
  /** Which width the picture shows at, per layout: "(min-width: 600px) 50vw, 100vw". Default the img's sizes. */
  sizes?: string;
}

export interface ImageProps
  extends
    Omit<
      ImgHTMLAttributes<HTMLImageElement>,
      "className" | "style" | "children" | "alt" | "src"
    >,
    Omit<ImageVariantProps, "placeholder"> {
  /** The picture's address; may be absent while state is loading. With sources, the fallback file (JPEG or PNG). */
  src?: string;
  /**
   * Modern encodings, best first (AVIF, then WebP): renders a <picture> whose <img> keeps src, srcSet,
   * width and height as the fallback. Pass the width and height recorded for the files, so the frame
   * holds its room before any of them loads.
   */
  sources?: readonly ImageSource[];
  /** What the picture shows; "" when it is decorative. Required. */
  alt: string;
  /** loading: the address is still being fetched; the frame holds the picture's room as a placeholder. Default ready. */
  state?: "ready" | "loading";
  /** Names the placeholder of a picture that has alt text while state is loading. */
  loadingLabel?: string;
  className?: string;
  ref?: Ref<HTMLImageElement>;
}

function assign<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

/**
 * A picture at a fixed aspect ratio, lazy-loaded by default. Until it decodes, and while its address loads, the
 * frame is a placeholder at the same ratio, so nothing moves when the picture arrives.
 */
export function Image({
  ratio,
  sizing,
  fit,
  corner,
  alt,
  src,
  sources,
  state = "ready",
  loadingLabel = imageCopy.loading,
  loading = "lazy",
  decoding = "async",
  onLoad,
  onError,
  className,
  ref,
  ...rest
}: ImageProps) {
  const { className: root, ...data } = imageAttributes({
    ratio,
    sizing,
    fit,
    corner,
  });
  const [settled, setSettled] = useState<string>();
  if (state === "loading" || src === undefined)
    return (
      <span
        {...data}
        data-pending=""
        role={alt ? "img" : undefined}
        aria-label={alt ? loadingLabel : undefined}
        aria-busy="true"
        aria-hidden={alt ? undefined : true}
        className={cx(root, className)}
      />
    );
  // A cached picture is complete before React attaches; the ref sees it at once.
  const attach: RefCallback<HTMLImageElement> = (el) => {
    if (el?.complete) setSettled(src);
    assign(ref, el);
  };
  const img = (
    <img
      ref={attach}
      {...rest}
      {...data}
      data-pending={settled === src ? undefined : ""}
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      onLoad={(e) => {
        setSettled(src);
        onLoad?.(e);
      }}
      onError={(e) => {
        setSettled(src);
        onError?.(e);
      }}
      className={cx(root, className)}
    />
  );
  if (!sources?.length) return img;
  return (
    <picture>
      {sources.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={s.sizes ?? rest.sizes} width={rest.width} height={rest.height} />
      ))}
      {img}
    </picture>
  );
}
